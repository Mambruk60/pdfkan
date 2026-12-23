import { useState } from "react";
import { Wrench } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { baseName } from "../lib/utils";

export default function RepairTool() {
  const { file, onFiles } = useSingleFile();
  const [name, setName] = useState("repaired");
  const { busy, result, run, reset } = useProcessor({ id: "repair", name: "Repair PDF" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      let doc;
      try {
        doc = await PDFDocument.load(file.bytes, {
          ignoreEncryption: true,
          throwOnInvalidObject: false,
          warnOnInvalidObjects: false,
        });
      } catch {
        throw new Error(`${file.name} could not be read at all - nothing to rebuild`);
      }
      const bytes = await doc.save({ useObjectStreams: false, rewrite: true });
      setName((n) => n || `${baseName(file.name)}-repaired`);
      return {
        name: `${name.trim() || `${baseName(file.name)}-repaired`}.pdf`,
        mime: "application/pdf",
        bytes,
      };
    });

  return (
    <ToolPage
      title="Repair PDF"
      description="Rebuild a file's internal structure from scratch. Many broken files come back readable."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Repair PDF
        </Button>
      )}
    >
      {file ? (
        <>
          <div className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm text-warning">
            <strong className="mb-1 block text-[11px] uppercase tracking-wider">How this works</strong>
            pdfkan re-reads the document, rebuilds its cross-reference table and writes a fresh file. It can
            rescue files that other apps refuse to open.
          </div>
          <Field label="Output filename" htmlFor="repair-name">
            <Input id="repair-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => reset()} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Wrench className="h-6 w-6" />}
          title="Select corrupted PDF"
          hint="Tap to browse local files"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
