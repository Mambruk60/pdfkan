import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import { degrees } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Skeleton } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile, canvasToDataUrl } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPages } from "../lib/pdf";
import { baseName } from "../lib/utils";

const PREVIEW_CAP = 60;

export default function RotateTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [rotations, setRotations] = useState<number[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [name, setName] = useState("rotated");
  const [loading, setLoading] = useState(false);
  const { busy, result, run, reset } = useProcessor({ id: "rotate", name: "Putar PDF" });

  useEffect(() => {
    let alive = true;
    if (!file) {
      setThumbs([]);
      setRotations([]);
      setTotalPages(0);
      return;
    }
    setName(`${baseName(file.name)}-rotated`);
    setLoading(true);
    (async () => {
      const doc = await loadPdf(file.bytes);
      const total = doc.getPageCount();
      const pages = Array.from({ length: Math.min(total, PREVIEW_CAP) }, (_, i) => i + 1);
      const canvases = await renderPages(file.bytes, pages, 0.45);
      if (!alive) return;
      setThumbs(canvases.map(canvasToDataUrl));
      setRotations(Array.from({ length: total }, () => 0));
      setTotalPages(total);
      setLoading(false);
    })().catch(() => {
      if (alive) setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [file]);

  const rotate = (i: number) =>
    setRotations((prev) => prev.map((r, j) => (j === i ? (r + 90) % 360 : r)));

  const rotateAll = () =>
    setRotations((prev) => prev.map((r) => (r + 90) % 360));

  const resetRotations = () => setRotations((prev) => prev.map(() => 0));

  const apply = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const doc = await loadPdf(file.bytes);
      doc.getPages().forEach((page, i) => {
        const extra = rotations[i] ?? 0;
        if (extra) page.setRotation(degrees((page.getRotation().angle + extra) % 360));
      });
      return {
        name: `${name.trim() || "rotated"}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  const anyRotation = rotations.some((r) => r !== 0);

  return (
    <ToolPage
      title="Putar PDF"
      description="Ketuk halaman untuk memutar 90 derajat, atau putar semuanya sekaligus. Berkas diubah saat kamu menyimpan."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || !anyRotation} loading={busy} onClick={apply}>
          Simpan PDF yang diputar
        </Button>
      )}
    >
      {file ? (
        <>
          {loading ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="status" aria-label="Memuat pratinjau halaman">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="aspect-[3/4]" />
              ))}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={rotateAll} disabled={totalPages === 0}>
                  <RotateCw className="h-4 w-4" aria-hidden /> Putar semua 90°
                </Button>
                <Button variant="ghost" onClick={resetRotations} disabled={!anyRotation}>
                  Reset putaran
                </Button>
              </div>
              {totalPages > thumbs.length ? (
                <p className="text-xs text-muted">
                  Pratinjau {thumbs.length} halaman pertama. Tombol &quot;Putar semua&quot; berlaku untuk {totalPages}{" "}
                  halaman.
                </p>
              ) : null}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {thumbs.map((t, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => rotate(i)}
                    aria-label={`Putar halaman ${i + 1}, sekarang ${rotations[i] ?? 0} derajat`}
                    className="relative overflow-hidden rounded-sm border border-border bg-white"
                  >
                    <img
                      src={t}
                      alt=""
                      className="w-full transition-transform duration-base"
                      style={{ transform: `rotate(${rotations[i] ?? 0}deg)` }}
                    />
                    <span className="absolute right-1 top-1 rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                      {i + 1}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          <Field label="Nama berkas keluaran" htmlFor="rotate-name">
            <Input id="rotate-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); setThumbs([]); setRotations([]); setTotalPages(0); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<RotateCw className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai memutar"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
