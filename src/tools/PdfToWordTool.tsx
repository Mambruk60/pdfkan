import { useEffect, useState } from "react";
import { FileType } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { extractParagraphs, loadPdf, renderPages } from "../lib/pdf";
import { ocrCanvas } from "../lib/ocr";
import { buildDocx, type DocxTable } from "../lib/docx";
import { extractTables } from "../lib/tables";
import { baseName } from "../lib/utils";

type Mode = "fast" | "ocr";

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export default function PdfToWordTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [mode, setMode] = useState<Mode>("fast");
  const [pageBreaks, setPageBreaks] = useState(true);
  const [name, setName] = useState("converted");
  const [progress, setProgress] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "pdf-to-word", name: "PDF ke Word" });

  useEffect(() => {
    if (file) setName(`${baseName(file.name)}-word`);
  }, [file]);

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      let pages: string[][];
      if (mode === "ocr") {
        const doc = await loadPdf(file.bytes);
        const count = doc.getPageCount();
        const canvases = await renderPages(
          file.bytes,
          Array.from({ length: count }, (_, i) => i + 1),
          2
        );
        pages = [];
        for (let i = 0; i < canvases.length; i++) {
          setProgress(`OCR halaman ${i + 1} dari ${count}...`);
          try {
            const text = await ocrCanvas(canvases[i]);
            pages.push(
              text
                .split(/\n\s*\n/)
                .map((s) => s.replace(/\s+/g, " ").trim())
                .filter(Boolean)
            );
          } finally {
            setProgress(null);
          }
        }
      } else {
        pages = await extractParagraphs(file.bytes);
      }
      if (!pages.some((paras) => paras.some((p) => p.trim().length > 0))) {
        throw new Error(
          mode === "ocr"
            ? "OCR tidak menemukan teks di dokumen ini"
            : "Tidak ada lapisan teks - PDF ini mungkin hasil pindaian gambar. Coba OCR mendalam."
        );
      }
      let tables: DocxTable[] = [];
      if (mode === "fast") {
        tables = (await extractTables(file.bytes).catch(() => [])).map((t) => ({ page: t.page, rows: t.rows }));
      }
      const bytes = await buildDocx(pages, pageBreaks, { tables, title: name.trim() || undefined });
      const paraCount = pages.reduce((n, paras) => n + paras.length, 0);
      setInfo(
        `${pages.length} halaman · ${paraCount} paragraf${tables.length ? ` · ${tables.length} tabel` : ""} siap diekspor ke Word.`
      );
      return {
        name: `${name.trim() || `${baseName(file.name)}-word`}.docx`,
        mime: DOCX_MIME,
        bytes,
      };
    });

  return (
    <ToolPage
      title="PDF ke Word"
      description="Ubah teks PDF menjadi dokumen Word (.docx) yang bisa diedit. Tata letak kolom dan gambar tidak ikut; teks disusun ulang menjadi paragraf."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Konversi ke Word
        </Button>
      )}
    >
      {file ? (
        <>
          <Segmented<Mode>
            label="Mode ekstraksi"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setInfo(null);
            }}
            options={[
              { value: "fast", label: "Pindai cepat", sub: "Lapisan teks" },
              { value: "ocr", label: "OCR mendalam", sub: "Model lokal" },
            ]}
          />
          {mode === "ocr" ? (
            <p className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
              OCR lebih lambat: setiap halaman dirender lalu dipindai model lokal di perangkatmu. Tidak ada yang dikirim
              ke server.
            </p>
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={pageBreaks}
              onChange={(e) => setPageBreaks(e.target.checked)}
              className="accent-accent-strong"
            />
            Sisipkan pemisah halaman antar halaman PDF
          </label>
          {progress ? (
            <p role="status" className="font-mono text-xs text-accent-strong">
              {progress}
            </p>
          ) : null}
          {info ? <p className="text-sm text-muted">{info}</p> : null}
          <Field label="Nama berkas keluaran" htmlFor="p2w-name">
            <Input id="p2w-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
                setInfo(null);
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<FileType className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mengubah teks PDF menjadi Word"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
