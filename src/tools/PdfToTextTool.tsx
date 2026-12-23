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
  const { file, onFiles } = useSingleFile();
  const [mode, setMode] = useState<Mode>("fast");
  const [name, setName] = useState("extracted");
  const [text, setText] = useState<string | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "pdf-to-text", name: "PDF to Text" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      const out = await extractText(file.bytes);
      if (!out.replace(/--- page \d+ ---/g, "").trim()) {
        throw new Error("No text layer found - this PDF is probably scanned images");
      }
      setText(out);
      const bytes = new TextEncoder().encode(out);
      return { name: `${name.trim() || `${baseName(file.name)}-extracted`}.txt`, mime: "text/plain", bytes };
    });

  return (
    <ToolPage
      title="PDF to Text"
      description="Pull the text layer out of a document. Fast scan reads what is already there."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || mode === "ocr"} loading={busy} onClick={process}>
          Extract text
        </Button>
      )}
    >
      {file ? (
        <>
          <Segmented<Mode>
            label="Extraction mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: "fast", label: "Fast scan", sub: "Text layer" },
              { value: "ocr", label: "Deep OCR", sub: "Not ready yet" },
            ]}
          />
          {mode === "ocr" ? (
            <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
              OCR needs the offline engine build. Fast scan works on any PDF that already has a text layer.
            </p>
          ) : null}
          <Field label="Output filename" htmlFor="p2t-name">
            <Input id="p2t-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {text ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Extracted text</span>
                <button
                  className="flex items-center gap-1 text-xs text-accent-strong"
                  onClick={() => navigator.clipboard?.writeText(text)}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden /> Copy
                </button>
              </div>
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-surface p-3 font-mono text-xs leading-relaxed">
                {text}
              </pre>
            </div>
          ) : null}
          {result ? <ResultCard result={result} onReset={() => { reset(); setText(null); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<FileText className="h-6 w-6" />}
          title="Select PDF"
          hint="Tap to browse files"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
