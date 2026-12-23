import { useState } from "react";
import { Copy, FileText } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { extractText } from "../lib/pdf";
import { baseName } from "../lib/utils";

type Mode = "fast" | "ocr";

export default function PdfToTextTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [mode, setMode] = useState<Mode>("fast");
  const [name, setName] = useState("extracted");
  const [text, setText] = useState<string | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "pdf-to-text", name: "PDF ke Teks" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const out = await extractText(file.bytes);
      if (!out.replace(/--- page \d+ ---/g, "").trim()) {
        throw new Error("Tidak ada lapisan teks - PDF ini mungkin hasil pindaian gambar");
      }
      setText(out);
      const bytes = new TextEncoder().encode(out);
      return { name: `${name.trim() || `${baseName(file.name)}-extracted`}.txt`, mime: "text/plain", bytes };
    });

  return (
    <ToolPage
      title="PDF ke Teks"
      description="Ambil lapisan teks dari dokumen. Pindai cepat membaca yang sudah ada."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || mode === "ocr"} loading={busy} onClick={process}>
          Ekstrak teks
        </Button>
      )}
    >
      {file ? (
        <>
          <Segmented<Mode>
            label="Mode ekstraksi"
            value={mode}
            onChange={setMode}
            options={[
              { value: "fast", label: "Pindai cepat", sub: "Lapisan teks" },
              { value: "ocr", label: "OCR mendalam", sub: "Belum siap" },
            ]}
          />
          {mode === "ocr" ? (
            <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
              OCR butuh build mesin offline. Pindai cepat berfungsi untuk PDF yang sudah punya lapisan teks.
            </p>
          ) : null}
          <Field label="Nama berkas keluaran" htmlFor="p2t-name">
            <Input id="p2t-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {text ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold naikpercase tracking-wider text-muted">Teks hasil ekstrak</span>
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
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); setText(null); }} /> : null}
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
