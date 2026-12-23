import { useState } from "react";
import { Zap } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, rasterizePdf } from "../lib/pdf";
import { baseName, formatBytes } from "../lib/utils";

type Strategy = "high" | "standard" | "smallest";

const DETAILS: Record<Strategy, { text: string; reduction: string }> = {
  high: {
    text: "Keeps every page as-is and only rebuilds the file structure. Teks tetap tajam and selectable. Use it when the file just needs tidying.",
    reduction: "often small",
  },
  standard: {
    text: "Flattens pages to images at 150 DPI. Much smaller for photo-heavy files, but text stops being selectable.",
    reduction: "usually big",
  },
  smallest: {
    text: "Flattens at 96 DPI with lower image quality. The smallest output, the softest look. Best for previews and email limits.",
    reduction: "biggest",
  },
};

export default function CompressTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [name, setName] = useState("compressed");
  const [strategy, setStrategy] = useState<Strategy>("high");
  const [info, setInfo] = useState<{ before: number; after: number } | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "compress", name: "Kompres PDF" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      let bytes: Uint8Array;
      if (strategy === "high") {
        const doc = await loadPdf(file.bytes);
        bytes = await doc.save({ useObjectStreams: true });
      } else if (strategy === "standard") {
        bytes = await rasterizePdf(file.bytes, 1.5, 0.8);
      } else {
        bytes = await rasterizePdf(file.bytes, 1.0, 0.6);
      }
      // Never hand back a bigger file.
      const out = bytes.byteLength < file.bytes.byteLength ? bytes : new Uint8Array(file.bytes);
      setInfo({ before: file.bytes.byteLength, after: out.byteLength });
      const outBase = name.trim() || `${baseName(file.name)}-compressed`;
      return { name: `${outBase}.pdf`, mime: "application/pdf", bytes: out };
    });

  return (
    <ToolPage
      title="Kompres PDF"
      description="Bangun ulang berkas untuk membuang bagian yang tak perlu. Kalau tidak mengecil, berkas asli yang disimpan."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Kompres PDF
        </Button>
      )}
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
          <Segmented<Strategy>
            label="Strategi kompresi"
            value={strategy}
            onChange={(s) => {
              setStrategy(s);
              setInfo(null);
            }}
            options={[
              { value: "high", label: "Kualitas tinggi", sub: "Teks tetap tajam" },
              { value: "standard", label: "Standar", sub: "Seimbang" },
              { value: "smallest", label: "Paling kecil", sub: "Hemat maks" },
            ]}
          />
          <div className="rounded-lg border border-border bg-surface p-4 text-sm">
            <p className="mb-1 text-[11px] font-semibold naikpercase tracking-wider text-muted">Detail strategi</p>
            <p className="text-muted">{DETAILS[strategy].text}</p>
            <p className="mt-1 text-xs text-accent-strong">Expected reduction: {DETAILS[strategy].reduction}</p>
          </div>
          <Field label="Nama berkas keluaran" htmlFor="compress-name">
            <Input id="compress-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {info ? (
            <p className="text-sm text-muted">
              {formatBytes(info.before)} &rarr; {formatBytes(info.after)}{" "}
              {info.after < info.before
                ? `(${Math.round((1 - info.after / info.before) * 100)}% lebih kecil)`
                : "(sudah rapat - berkas asli disimpan)"}
            </p>
          ) : null}
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); setInfo(null); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Zap className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai kompresi"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
