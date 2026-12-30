import { useEffect, useState } from "react";
import { Copy, FileText } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented } from "../components/ui";
import { PageRangeField, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { extractText, loadPdf, renderPages, type TextEngine } from "../lib/pdf";
import { ocrCanvas, type OcrLang } from "../lib/ocr";
import { cleanScanCanvas } from "../lib/scanClean";
import { baseName, resolvePageSelection } from "../lib/utils";

type Mode = "fast" | "ocr";

export default function PdfToTextTool() {
  const { file, onFiles } = useSingleFile();
  const [mode, setMode] = useState<Mode>("fast");
  const [engine, setEngine] = useState<TextEngine>("auto");
  const [lang, setLang] = useState<OcrLang>("eng");
  const [clean, setClean] = useState(true);
  const [range, setRange] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [name, setName] = useState("extracted");
  const [text, setText] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "pdf-to-text", name: "PDF ke Teks" });

  useEffect(() => {
    let alive = true;
    setRange("");
    if (!file) {
      setPageCount(0);
      return;
    }
    loadPdf(file.bytes)
      .then((doc) => alive && setPageCount(doc.getPageCount()))
      .catch(() => alive && setPageCount(0));
    return () => {
      alive = false;
    };
  }, [file]);

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const doc = await loadPdf(file.bytes);
      const count = doc.getPageCount();
      const pages = resolvePageSelection(range, count);
      if (!pages) throw new Error("Rentang halaman tidak valid. Gunakan format seperti 1-3,5.");
      let out: string;
      try {
        if (mode === "ocr") {
          const canvases = await renderPages(file.bytes, pages, 2);
          const parts: string[] = [];
          for (let i = 0; i < canvases.length; i++) {
            setProgress(`OCR halaman ${i + 1} dari ${pages.length} (hal. ${pages[i]})...`);
            const source = clean ? cleanScanCanvas(canvases[i]) : canvases[i];
            const t = await ocrCanvas(source, lang);
            parts.push(`--- page ${pages[i]} ---\n${t.trim()}`);
          }
          out = parts.join("\n\n");
        } else {
          out = await extractText(file.bytes, pages, engine);
        }
      } finally {
        setProgress(null);
      }
      if (!out.replace(/--- page \d+ ---/g, "").trim()) {
        throw new Error(
          mode === "ocr"
            ? "OCR tidak menemukan teks di dokumen ini"
            : "Tidak ada lapisan teks - PDF ini mungkin hasil pindaian gambar. Coba OCR mendalam."
        );
      }
      setText(out);
      return {
        name: `${name.trim() || `${baseName(file.name)}-extracted`}.txt`,
        mime: "text/plain",
        bytes: new TextEncoder().encode(out),
      };
    });

  return (
    <ToolPage
      title="PDF ke Teks"
      description="Ambil lapisan teks dari dokumen, atau pindai gambarnya dengan OCR lokal."
      action={
        result ? undefined : (
          <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
            Ekstrak teks
          </Button>
        )
      }
    >
      {file ? (
        <>
          <Segmented<Mode>
            label="Mode ekstraksi"
            value={mode}
            onChange={setMode}
            options={[
              { value: "fast", label: "Pindai cepat", sub: "Lapisan teks" },
              { value: "ocr", label: "OCR mendalam", sub: "Model lokal" },
            ]}
          />
          {mode === "fast" ? (
            <Segmented<TextEngine>
              label="Mesin teks"
              value={engine}
              onChange={setEngine}
              options={[
                { value: "auto", label: "Otomatis", sub: "pdf.js + cadangan PDFium" },
                { value: "pdfium", label: "PDFium", sub: "Mesin kedua" },
              ]}
            />
          ) : null}
          {mode === "ocr" ? (
            <>
              <p className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
                OCR lebih lambat: setiap halaman dirender lalu dipindai model lokal di perangkatmu. Tidak ada yang
                dikirim ke server.
              </p>
              <Segmented<OcrLang>
                label="Bahasa OCR"
                value={lang}
                onChange={setLang}
                options={[
                  { value: "eng", label: "Inggris" },
                  { value: "ind", label: "Indonesia" },
                  { value: "eng+ind", label: "Inggris + Indonesia" },
                ]}
              />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} className="accent-accent-strong" />
                Rapikan pindaian (luruskan &amp; pertegas)
              </label>
            </>
          ) : null}
          <PageRangeField
            id="p2t-range"
            value={range}
            onChange={setRange}
            pageCount={pageCount}
            hint={pageCount ? undefined : "Membaca jumlah halaman..."}
          />
          {progress ? (
            <p role="status" className="font-mono text-xs text-accent-strong">
              {progress}
            </p>
          ) : null}
          <Field label="Nama berkas keluaran" htmlFor="p2t-name">
            <Input id="p2t-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {text ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Teks hasil ekstrak</span>
                <button
                  className="flex items-center gap-1 text-xs text-accent-strong"
                  onClick={() => navigator.clipboard?.writeText(text)}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden /> Salin
                </button>
              </div>
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-surface p-3 font-mono text-xs leading-relaxed">
                {text}
              </pre>
            </div>
          ) : null}
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                setText(null);
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<FileText className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk memilih berkas"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
