import { useState } from "react";
import { Zap } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Pill, Segmented } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, rasterizePdf } from "../lib/pdf";
import { compressToTarget } from "../lib/compress";
import { qpdfCompress } from "../lib/engines/qpdf";
import { optimizePdfImages } from "../lib/engines/imageOptimize";
import { baseName, formatBytes } from "../lib/utils";

type Strategy = "high" | "standard" | "smallest" | "target";

const PRESETS = [200, 500, 900] as const;

const DETAILS: Record<Strategy, { text: string; reduction: string }> = {
  high: {
    text: "Halaman dibiarkan utuh dan hanya struktur berkas yang dibangun ulang. Teks tetap tajam dan bisa dipilih.",
    reduction: "sering kecil",
  },
  standard: {
    text: "Halaman diratakan menjadi gambar 150 DPI. Jauh lebih kecil untuk berkas berisi foto, tetapi teks tidak bisa dipilih lagi.",
    reduction: "biasanya besar",
  },
  smallest: {
    text: "Diratakan 96 DPI dengan kualitas lebih rendah. Hasil paling kecil, tampilan paling lembut. Cocok untuk pratinjau dan batas email.",
    reduction: "paling besar",
  },
  target: {
    text: "Mencoba resolusi dan kualitas dari yang paling tajam sampai hasilnya muat di target. Teks tidak bisa dipilih lagi setelah dirasterisasi.",
    reduction: "sesuai target",
  },
};

function parseTarget(s: string): number {
  return parseFloat(s.replace(",", "."));
}

export default function CompressTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [name, setName] = useState("compressed");
  const [strategy, setStrategy] = useState<Strategy>("high");
  const [targetKB, setTargetKB] = useState("500");
  const [progress, setProgress] = useState<string | null>(null);
  const [info, setInfo] = useState<{ before: number; after: number } | null>(null);
  const [targetInfo, setTargetInfo] = useState<{ reached: boolean; note: string } | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "compress", name: "Kompres PDF" });

  const clearOutput = () => {
    setInfo(null);
    setTargetInfo(null);
    setProgress(null);
  };

  const pickTarget = (value: string) => {
    setTargetKB(value);
    clearOutput();
    reset();
  };

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      let bytes: Uint8Array;
      if (strategy === "high") {
        const doc = await loadPdf(file.bytes);
        let best: Uint8Array = await doc.save({ useObjectStreams: true });
        try {
          // qpdf's lossless pass (recompress-flate, object streams, level 9) often beats a plain rebuild.
          const q = await qpdfCompress(file.bytes);
          if (q.byteLength < best.byteLength) best = q;
        } catch {
          /* qpdf engine unavailable: keep the plain rebuild */
        }
        try {
          // Re-encode embedded JPEGs with MozJPEG: smaller file, text stays selectable.
          const img = await optimizePdfImages(file.bytes, 82);
          if (img.changed && img.bytes.byteLength < best.byteLength) {
            let cand = img.bytes;
            try {
              const q2 = await qpdfCompress(cand.slice().buffer as ArrayBuffer);
              if (q2.byteLength < cand.byteLength) cand = q2;
            } catch {
              /* keep the MozJPEG result */
            }
            if (cand.byteLength < best.byteLength) best = cand;
          }
        } catch {
          /* image optimiser unavailable: keep the rebuild */
        }
        bytes = best;
      } else if (strategy === "standard") {
        bytes = await rasterizePdf(file.bytes, 1.5, 0.8);
      } else if (strategy === "smallest") {
        bytes = await rasterizePdf(file.bytes, 1.0, 0.6);
      } else {
        const kb = parseTarget(targetKB);
        if (!Number.isFinite(kb) || kb <= 0) throw new Error("Ukuran target tidak valid");
        const targetBytes = Math.round(kb * 1024);
        try {
          const res = await compressToTarget(file.bytes, targetBytes, setProgress);
          bytes = res.bytes;
          if (res.attempt === "asli") {
            setTargetInfo({ reached: true, note: "Berkas sudah di bawah target - berkas asli dipertahankan." });
          } else if (res.attempt === "rebuild") {
            setTargetInfo({ reached: true, note: "Target tercapai tanpa menurunkan kualitas (rebuild struktur)." });
          } else if (res.reached) {
            setTargetInfo({ reached: true, note: `Target tercapai (${res.attempt}).` });
          } else {
            setTargetInfo({
              reached: false,
              note: `Target belum tercapai - hasil terkecil yang bisa dibuat ${formatBytes(res.bytes.byteLength)}. Coba target lebih besar.`,
            });
          }
        } finally {
          setProgress(null);
        }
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
      description="Perkecil berkas dengan strategi pilihanmu, atau tentukan target ukuran dalam KB. Kalau tidak mengecil, berkas asli yang disimpan."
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
              clearOutput();
            }}
          />
          <Segmented<Strategy>
            label="Strategi kompresi"
            value={strategy}
            onChange={(s) => {
              setStrategy(s);
              clearOutput();
              reset();
            }}
            options={[
              { value: "high", label: "Kualitas tinggi", sub: "Teks tetap tajam" },
              { value: "standard", label: "Standar", sub: "Seimbang" },
              { value: "smallest", label: "Paling kecil", sub: "Hemat maks" },
              { value: "target", label: "Target ukuran", sub: "200/500/900 KB" },
            ]}
          />
          {strategy === "target" ? (
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Preset target">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Preset target ukuran">
                  {PRESETS.map((kb) => (
                    <Pill key={kb} active={parseTarget(targetKB) === kb} onClick={() => pickTarget(String(kb))}>
                      {kb} KB
                    </Pill>
                  ))}
                </div>
              </Field>
              <Field label="Ukuran target (KB)" htmlFor="compress-target-kb" hint="Boleh isi angka sendiri, mis. 350.">
                <Input
                  id="compress-target-kb"
                  type="number"
                  min={10}
                  step={10}
                  value={targetKB}
                  onChange={(e) => pickTarget(e.target.value)}
                />
              </Field>
            </div>
          ) : null}
          <div className="rounded-lg border border-border bg-surface p-4 text-sm">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">Detail strategi</p>
            <p className="text-muted">{DETAILS[strategy].text}</p>
            <p className="mt-1 text-xs text-accent-strong">Perkiraan pengurangan: {DETAILS[strategy].reduction}</p>
          </div>
          {progress ? (
            <p role="status" className="font-mono text-xs text-accent-strong">
              {progress}
            </p>
          ) : null}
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
          {targetInfo ? (
            <p
              role="status"
              className={
                "rounded-md border px-3 py-2 text-xs " +
                (targetInfo.reached
                  ? "border-success/40 bg-success/10 text-success"
                  : "border-warning/40 bg-warning/10 text-warning")
              }
            >
              {targetInfo.note}
            </p>
          ) : null}
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
                clearOutput();
              }}
            />
          ) : null}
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
