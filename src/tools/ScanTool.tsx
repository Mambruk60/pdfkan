import { useEffect, useRef, useState } from "react";
import { Scan } from "lucide-react";
import { PDFDocument, type PDFImage } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented, Select, Switch } from "../components/ui";
import { useToast } from "../components/Toast";
import { FileCard, ResultCard, ToolPage } from "./shared";
import { useProcessor } from "./useProcessor";
import { MM_TO_PT } from "../lib/pdf";
import { cleanScanCanvas } from "../lib/scanClean";
import { cropDocumentCanvas, cropToCardCanvas, correctPerspective } from "../lib/scanCrop";
import type { OcrLang } from "../lib/ocr";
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

/* ---------- image helpers ---------- */

async function fileToCanvas(it: Item): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(new Blob([it.bytes], { type: it.type }));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}

async function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.92): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/jpeg", quality));
  return new Uint8Array(await blob.arrayBuffer());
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
  };

  const clearAll = () => {
    items.forEach((it) => URL.revokeObjectURL(it.url));
    urlsRef.current.clear();
    setItems([]);
  };

  const generate = () =>
    run(async () => {
      if (items.length === 0) throw new Error("Tambahkan minimal satu gambar dulu");
      const marginPt = Number(margin) * MM_TO_PT;
      const doc = await PDFDocument.create();

      // 1. Assemble the scanned PDF: crop -> deskew/contrast -> embed each image.
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        setProgress(`Memproses halaman ${i + 1} dari ${items.length}...`);
        let canvas = await fileToCanvas(it);
        if (crop) canvas = mode === "card" ? cropToCardCanvas(canvas) : cropDocumentCanvas(canvas);
        if (perspective) canvas = correctPerspective(canvas);
        if (clean) canvas = cleanScanCanvas(canvas);
        const jpeg = await canvasToJpeg(canvas);
        const img = await doc.embedJpg(jpeg);
        addPage(doc, img, size, marginPt);
      }
      setProgress(null);

      let bytes: Uint8Array = await doc.save();
      let ocrText = "";

      // 2. One OCR pass adds an invisible text layer (searchable in any PDF reader)
      //    and returns the text for the library's full-text search. The pages are
      //    already deskewed/cleaned above, so re-cleaning is skipped.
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
        } catch {
          /* OCR found no text or failed: keep the image-only PDF. */
        }
        setProgress(null);
      }

      const fileName = `${name.trim() || "pindaian"}.pdf`;

      if (saveToLibrary) {
        const { doc: libDoc } = await addLibraryDoc({
          name: fileName,
          mime: "application/pdf",
          bytes,
          source: "Pemindai",
        });
        if (ocrText.trim()) {
          await setLibraryText(libDoc.id, ocrText);
        }
        toast("success", `${fileName} disimpan ke Pustaka`);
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
          {items.map((it) => (
            <FileCard
              key={it.id}
              name={it.name}
              thumb={it.url}
              meta={formatBytes(it.size)}
              onRemove={() => removeItem(it.id)}
            />
          ))}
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
            </>
          ) : null}
        </>
      )}
    </ToolPage>
  );
}