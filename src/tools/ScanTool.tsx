import { useEffect, useRef, useState } from "react";
import { Scan } from "lucide-react";
import { PDFDocument, type PDFImage } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented, Select, Switch } from "../components/ui";
import { useToast } from "../components/Toast";
import { FileCard, ResultCard, ToolPage } from "./shared";
import { useProcessor } from "./useProcessor";
import { MM_TO_PT } from "../lib/pdf";
import { fileToCanvas, canvasToJpeg } from "../lib/image";
import { cleanScanCanvas } from "../lib/scanClean";
import { cropDocumentCanvas, cropToCardCanvas, correctPerspective } from "../lib/scanCrop";
import type { OcrLang, OcrWord } from "../lib/ocr";
import { ocrCanvasWords } from "../lib/ocr";
import { addSearchableOcr } from "../lib/ocrPdf";
import { addLibraryDoc, setLibraryText } from "../lib/library";
import { formatBytes } from "../lib/utils";

type Item = { id: string; name: string; bytes: ArrayBuffer; type: string; size: number; url: string };
type PageSize = "auto" | "a4" | "letter";
type Margin = "0" | "10" | "20";
type ScanMode = "document" | "card";

const PAGE_SIZES: Record<Exclude<PageSize, "auto">, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

/** Halaman yang diproses worker: JPEG siap disisipkan ke PDF. */
type ProcessedPage = {
  id: string;
  name: string;
  jpeg: Uint8Array;
  width: number;
  height: number;
  skipped: boolean;
  reason?: string;
};

type OcrPageResult = {
  id: string;
  text: string;
  confidence: number; // 0-100 rata-rata kata pada halaman ini
  wordCount: number;
  lowConfidence: boolean;
};

const LOW_CONFIDENCE_THRESHOLD = 40;

/* ---------- image helpers (main thread: OCR needs a canvas from JPEG) ---------- */

async function jpegToCanvas(jpeg: Uint8Array): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}

function averageConfidence(words: OcrWord[]): number {
  if (words.length === 0) return 0;
  const sum = words.reduce((acc, w) => acc + w.confidence, 0);
  return sum / words.length;
}

function addPage(doc: PDFDocument, img: PDFImage, size: PageSize, marginPt: number) {
  if (size === "auto") {
    const page = doc.addPage([img.width + marginPt * 2, img.height + marginPt * 2]);
    page.drawImage(img, { x: marginPt, y: marginPt, width: img.width, height: img.height });
    return;
  }
  const [pw0, ph0] = PAGE_SIZES[size];
  const landscape = img.width > img.height;
  const pw = landscape ? ph0 : pw0;
  const ph = landscape ? pw0 : ph0;
  const availW = pw - marginPt * 2;
  const availH = ph - marginPt * 2;
  if (availW <= 0 || availH <= 0) throw new Error("Margin terlalu besar untuk ukuran halaman ini");
  const page = doc.addPage([pw, ph]);
  const scale = Math.min(availW / img.width, availH / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
}

/** Cek kuota IndexedDB sebelum menyimpan batch besar. */
async function ensureStorageQuota(bytesNeeded: number): Promise<void> {
  const estimate = await navigator.storage.estimate();
  const available = (estimate.quota ?? 0) - (estimate.usage ?? 0);
  if (bytesNeeded > available) {
    throw new Error(
      `Penyimpanan lokal hampir penuh (${formatBytes(available)} tersisa). ` +
        "Hapus berkas di Pustaka atau Riwayat sebelum menyimpan."
    );
  }
}

/* ---------- tool ---------- */

export default function ScanTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [name, setName] = useState("pindaian");
  const [size, setSize] = useState<PageSize>("a4");
  const [margin, setMargin] = useState<Margin>("10");
  const [mode, setMode] = useState<ScanMode>("document");
  const [crop, setCrop] = useState(true);
  const [perspective, setPerspective] = useState(true);
  const [clean, setClean] = useState(true);
  const [ocr, setOcr] = useState(true);
  const [ocrLang, setOcrLang] = useState<OcrLang>("eng+ind");
  const [saveToLibrary, setSaveToLibrary] = useState(true);
  const [progress, setProgress] = useState<string | null>(null);
  const [pageOcr, setPageOcr] = useState<Map<string, OcrPageResult>>(new Map());
  const urlsRef = useRef<Set<string>>(new Set());
  const toast = useToast();
  const { busy, result, run, reset } = useProcessor({ id: "scan", name: "Pemindai" });

  useEffect(
    () => () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current.clear();
    },
    []
  );

  const add = async (files: File[]) => {
    const next: Item[] = [];
    for (const f of files) {
      const url = URL.createObjectURL(f);
      urlsRef.current.add(url);
      next.push({ id: crypto.randomUUID(), name: f.name, bytes: await f.arrayBuffer(), type: f.type, size: f.size, url });
    }
    setItems((prev) => [...prev, ...next]);
    setPageOcr(new Map());
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const gone = prev.find((x) => x.id === id);
      if (gone) {
        URL.revokeObjectURL(gone.url);
        urlsRef.current.delete(gone.url);
      }
      return prev.filter((x) => x.id !== id);
    });
    setPageOcr((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  };

  const clearAll = () => {
    items.forEach((it) => URL.revokeObjectURL(it.url));
    urlsRef.current.clear();
    setItems([]);
    setPageOcr(new Map());
  };

  const generate = () =>
    run(async () => {
      if (items.length === 0) throw new Error("Tambahkan minimal satu gambar dulu");
      const marginPt = Number(margin) * MM_TO_PT;

      // ---- Fase 1: pemrosesan gambar (main thread, andalan) ----
      // Web Worker tersedia di src/workers/scanImage.worker.ts untuk offload
      // pemrosesan besar ke background thread; dipanggil langsung di sini
      // agar kompatibel di semua lingkungan (termasuk uji E2E).
      const processed: ProcessedPage[] = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        setProgress(`Memproses gambar ${i + 1} dari ${items.length}...`);
        let canvas: HTMLCanvasElement;
        try {
          canvas = await fileToCanvas(it.bytes, it.type);
        } catch {
          processed.push({ id: it.id, name: it.name, jpeg: new Uint8Array(0), width: 0, height: 0, skipped: true, reason: "Gagal memuat gambar" });
          continue;
        }
        if (crop) canvas = mode === "card" ? cropToCardCanvas(canvas) : cropDocumentCanvas(canvas);
        if (perspective) canvas = correctPerspective(canvas);
        if (clean) canvas = cleanScanCanvas(canvas);
        const jpeg = await canvasToJpeg(canvas);
        processed.push({ id: it.id, name: it.name, jpeg, width: canvas.width, height: canvas.height, skipped: false });
      }
      setProgress(null);

      const failed = processed.filter((p) => p.skipped);
      if (failed.length === processed.length) {
        throw new Error("Semua gambar gagal diproses: " + failed.map((p) => p.reason).join(", "));
      }

      // ---- Fase 2: susun PDF + OCR di main thread ----
      const doc = await PDFDocument.create();
      const ocrPages: OcrPageResult[] = [];
      let totalJpegBytes = 0;

      for (let i = 0; i < processed.length; i++) {
        const p = processed[i];
        if (p.skipped) continue;

        setProgress(`Menyusun halaman ${i + 1} dari ${processed.length}...`);
        const img = await doc.embedJpg(p.jpeg);
        addPage(doc, img, size, marginPt);
        totalJpegBytes += p.jpeg.byteLength;

        if (ocr) {
          setProgress(`OCR halaman ${i + 1} dari ${processed.length}...`);
          try {
            const canvas = await jpegToCanvas(p.jpeg);
            const { text, words } = await ocrCanvasWords(canvas, ocrLang);
            const conf = averageConfidence(words);
            ocrPages.push({
              id: p.id,
              text: text.trim(),
              confidence: conf,
              wordCount: words.length,
              lowConfidence: conf > 0 && conf < LOW_CONFIDENCE_THRESHOLD,
            });
          } catch {
            ocrPages.push({ id: p.id, text: "", confidence: 0, wordCount: 0, lowConfidence: false });
          }
        } else {
          ocrPages.push({ id: p.id, text: "", confidence: 0, wordCount: 0, lowConfidence: false });
        }
      }
      setProgress(null);

      // OCR pass: lapisan teks tersembunyi + teks untuk Pustaka (satu pass).
      let bytes: Uint8Array = await doc.save();
      let ocrText = "";

      if (ocr) {
        try {
          const res = await addSearchableOcr(bytes.slice().buffer as ArrayBuffer, {
            scale: 2,
            lang: ocrLang,
            clean: false,
            onProgress: setProgress,
          });
          bytes = res.bytes;
          ocrText = res.text;
          setProgress(null);
        } catch {
          /* OCR tidak menemukan teks: biarkan PDF hanya gambar. */
          setProgress(null);
        }
      }

      // Rekap confidence per halaman dari OCR worker (lebih akurat dari addSearchableOcr).
      for (const op of ocrPages) {
        setPageOcr((prev) => {
          const next = new Map(prev);
          next.set(op.id, op);
          return next;
        });
      }

      const fileName = `${name.trim() || "pindaian"}.pdf`;

      if (saveToLibrary) {
        // Guard kuota sebelum menyimpan batch besar.
        await ensureStorageQuota(bytes.byteLength + totalJpegBytes);

        const { doc: libDoc } = await addLibraryDoc({
          name: fileName,
          mime: "application/pdf",
          bytes,
          source: "Pemindai",
        });
        if (ocrText.trim()) {
          await setLibraryText(libDoc.id, ocrText);
        }
        const lowCount = ocrPages.filter((o) => o.lowConfidence).length;
        toast(
          "success",
          lowCount > 0
            ? `${fileName} disimpan. ${lowCount} halaman memiliki teks yang kurang jelas - periksa kembali.`
            : `${fileName} disimpan ke Pustaka`
        );
      }

      return { name: fileName, mime: "application/pdf", bytes };
    });

  return (
    <ToolPage
      title="Pemindai"
      description="Pindai dokumen atau kartu jadi PDF rapi: potong tepi, luruskan, perjelas, dan jadikan bisa dicari. Tersimpan di Pustaka."
      action={result ? undefined : (
        <Button className="w-full" disabled={items.length === 0} loading={busy} onClick={generate}>
          Pindai &amp; Simpan
        </Button>
      )}
    >
      {result ? (
        <ResultCard result={result} onReset={() => { reset(); clearAll(); }} />
      ) : (
        <>
          {items.length > 0 ? (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{items.length} gambar</p>
          ) : null}
          {items.map((it) => {
            const ocrInfo = pageOcr.get(it.id);
            const confidence = ocrInfo ? (
              <span className={`text-xs font-mono ${ocrInfo.lowConfidence ? "text-warning" : "text-muted"}`}>
                {ocrInfo.wordCount > 0 ? `${Math.round(ocrInfo.confidence)}% keyakinan` : "tanpa teks"}
              </span>
            ) : null;
            return (
              <FileCard
                key={it.id}
                name={it.name}
                thumb={it.url}
                meta={formatBytes(it.size)}
                badge={confidence}
                onRemove={() => removeItem(it.id)}
              />
            );
          })}
          <Dropzone
            accept="image/jpeg,image/png,image/webp"
            multiple
            icon={<Scan className="h-6 w-6" />}
            title="Pilih atau ambil foto dokumen"
            hint="JPG, PNG atau WebP. Di Android, pilih 'Kamera' untuk memindai langsung."
            onFiles={add}
          />

          {items.length > 0 ? (
            <>
              <div className="space-y-3 rounded-lg border border-border bg-surface/40 p-4">
                <label className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Mode pindaian</span>
                  <Segmented<ScanMode>
                    label="Mode pindaian"
                    value={mode}
                    onChange={setMode}
                    options={[
                      { value: "document", label: "Dokumen", sub: "Potong tepi halaman" },
                      { value: "card", label: "Kartu", sub: "Rasio kartu identitas" },
                    ]}
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Potong tepi</span>
                  <Switch checked={crop} onChange={setCrop} label="Potong tepi" />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Perbaiki perspektif</span>
                  <Switch checked={perspective} onChange={setPerspective} label="Perbaiki perspektif" />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Rapikan (luruskan + perjelas)</span>
                  <Switch checked={clean} onChange={setClean} label="Rapikan pindaian" />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Jadikan bisa dicari (OCR)</span>
                  <Switch checked={ocr} onChange={setOcr} label="OCR bisa dicari" />
                </label>
                {ocr ? (
                  <Field label="Bahasa OCR" htmlFor="scan-lang">
                    <Select id="scan-lang" value={ocrLang} onChange={(e) => setOcrLang(e.target.value as OcrLang)}>
                      <option value="ind">Indonesia</option>
                      <option value="eng">Inggris</option>
                      <option value="eng+ind">Indonesia + Inggris</option>
                    </Select>
                  </Field>
                ) : null}
              </div>

              <Segmented<PageSize>
                label="Ukuran halaman"
                value={size}
                onChange={setSize}
                options={[
                  { value: "a4", label: "A4", sub: "210 × 297 mm" },
                  { value: "letter", label: "Letter", sub: "216 × 279 mm" },
                  { value: "auto", label: "Ikut gambar", sub: "Ukuran asli" },
                ]}
              />
              <Segmented<Margin>
                label="Margin halaman"
                value={margin}
                onChange={setMargin}
                options={[
                  { value: "0", label: "0 mm", sub: "Tanpa margin" },
                  { value: "10", label: "10 mm", sub: "Rapat" },
                  { value: "20", label: "20 mm", sub: "Lega" },
                ]}
              />

              <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface/40 p-4">
                <span className="text-sm font-medium">Simpan ke Pustaka</span>
                <Switch checked={saveToLibrary} onChange={setSaveToLibrary} label="Simpan ke Pustaka" />
              </label>

              <Field label="Nama dokumen" htmlFor="scan-name" hint="Dipakai sebagai nama berkas dan entri Pustaka.">
                <Input id="scan-name" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>

              {progress ? (
                <p role="status" className="font-mono text-xs text-accent-strong">
                  {progress}
                </p>
              ) : null}

              {Array.from(pageOcr.values()).filter((o) => o.lowConfidence).length > 0 && (
                <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning" role="status">
                  {Array.from(pageOcr.values()).filter((o) => o.lowConfidence).length} halaman memiliki teks yang kurang jelas (confidence di bawah 40%). Periksa kembali hasil OCR.
                </p>
              )}
            </>
          ) : null}
        </>
      )}
    </ToolPage>
  );
}