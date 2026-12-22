import { useState } from "react";
import { Zap } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf } from "../lib/pdf";
import { baseName, formatBytes } from "../lib/utils";

export default function CompressTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [name, setName] = useState("compressed");
  const [info, setInfo] = useState<{ before: number; after: number } | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "compress", name: "Compress PDF" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      const doc = await loadPdf(file.bytes);
      const rebuilt = await doc.save({ useObjectStreams: true });
      // Same rule as a good compressor: never hand back a bigger file.
      const bytes = rebuilt.byteLength < file.bytes.byteLength ? rebuilt : new Uint8Array(file.bytes);
      setInfo({ before: file.bytes.byteLength, after: bytes.byteLength });
      const outBase = name.trim() || `${baseName(file.name)}-compressed`;
      return { name: `${outBase}.pdf`, mime: "application/pdf", bytes };
    });

  return (
    <ToolPage
      title="Compress PDF"
      description="Rebuild the file to drop dead weight. If nothing shrinks, you keep the original."
      action={
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Compress PDF
        </Button>
      }
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
            meta={formatBytes(file.bytes.byteLength)}
            onRemove={() => {
              resetFile();
              reset();
              setInfo(null);
            }}
          />
          <Field label="Output filename" htmlFor="compress-name">
            <Input id="compress-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {info ? (
            <p className="text-sm text-muted">
              {formatBytes(info.before)} &rarr; {formatBytes(info.after)}{" "}
              {info.after < info.before
                ? `(${Math.round((1 - info.after / info.before) * 100)}% smaller)`
                : "(already tight - original kept)"}
            </p>
          ) : null}
          {result ? <ResultCard result={result} onReset={() => reset()} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Zap className="h-6 w-6" />}
          title="Select PDF"
          hint="Tap to start compression"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
