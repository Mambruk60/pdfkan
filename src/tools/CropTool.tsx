import { useEffect, useState } from "react";
import { Crop } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented, Skeleton } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile, canvasToDataUrl } from "./shared";
import { useProcessor } from "./useProcessor";
import { MM_TO_PT, detectContentBoxes, loadPdf, pageDisplaySize, renderPage, setVisualCropBox } from "../lib/pdf";
import { baseName } from "../lib/utils";

type Mode = "manual" | "auto";

function mmValue(s: string): number {
  const v = parseFloat(s.replace(",", "."));
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}

export default function CropTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [pageCount, setPageCount] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [displaySize, setDisplaySize] = useState<{ width: number; height: number } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [mode, setMode] = useState<Mode>("manual");
  const [mTop, setMTop] = useState("0");
  const [mRight, setMRight] = useState("0");
  const [mBottom, setMBottom] = useState("0");
  const [mLeft, setMLeft] = useState("0");
  const [padMm, setPadMm] = useState("4");
  const [progress, setProgress] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [name, setName] = useState("cropped");
  const { busy, result, run, reset } = useProcessor({ id: "crop-pdf", name: "Potong PDF" });

  useEffect(() => {
    let alive = true;
    if (!file) {
      setPageCount(0);
      setPreview(null);
      setDisplaySize(null);
      setInfo(null);
      setProgress(null);
      return;
    }
    setName(`${baseName(file.name)}-cropped`);
    setLoadingPreview(true);
    setInfo(null);
    (async () => {
      const doc = await loadPdf(file.bytes);
      const total = doc.getPageCount();
      const size = pageDisplaySize(doc.getPage(0));
      const canvas = await renderPage(file.bytes, 1, 0.9);
      if (!alive) return;
      setPageCount(total);
      setDisplaySize(size);
      setPreview(canvasToDataUrl(canvas));
      setLoadingPreview(false);
    })().catch(() => {
      if (alive) setLoadingPreview(false);
    });
    return () => {
      alive = false;
    };
  }, [file]);

  const topPt = mmValue(mTop) * MM_TO_PT;
  const rightPt = mmValue(mRight) * MM_TO_PT;
  const bottomPt = mmValue(mBottom) * MM_TO_PT;
  const leftPt = mmValue(mLeft) * MM_TO_PT;
  const hasManual = topPt + rightPt + bottomPt + leftPt > 0;
  const fits =
    displaySize !== null &&
    displaySize.width - leftPt - rightPt > 4 &&
    displaySize.height - topPt - bottomPt > 4;
  const topPct = displaySize ? (topPt / displaySize.height) * 100 : 0;
  const bottomPct = displaySize ? (bottomPt / displaySize.height) * 100 : 0;
  const leftPct = displaySize ? (leftPt / displaySize.width) * 100 : 0;
  const rightPct = displaySize ? (rightPt / displaySize.width) * 100 : 0;

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const doc = await loadPdf(file.bytes);
      const pages = doc.getPages();
      if (mode === "manual") {
        if (!hasManual) throw new Error("Atur minimal satu margin atau pakai mode otomatis");
        if (!fits) throw new Error("Margin terlalu besar - halaman tidak menyisakan area yang cukup");
        const margins = { top: topPt, right: rightPt, bottom: bottomPt, left: leftPt };
        let cropped = 0;
        for (const page of pages) {
          const before = page.getCropBox();
          setVisualCropBox(page, margins);
          const after = page.getCropBox();
          if (after.width !== before.width || after.height !== before.height) cropped++;
        }
        setInfo(`${cropped} halaman dipotong.`);
      } else {
        const padPt = mmValue(padMm) * MM_TO_PT;
        const all = Array.from({ length: pages.length }, (_, i) => i + 1);
        try {
          const boxes = await detectContentBoxes(file.bytes, all, 0.7, padPt, (done, total) =>
            setProgress(`Memeriksa halaman ${done} dari ${total}...`)
          );
          let cropped = 0;
          pages.forEach((page, i) => {
            const box = boxes.get(i + 1);
            if (!box) return;
            page.setCropBox(box.x, box.y, box.width, box.height);
            cropped++;
          });
          if (cropped === 0) throw new Error("Tidak menemukan konten yang bisa dipotong");
          setInfo(`${cropped} halaman dirapikan ke area konten.`);
        } finally {
          setProgress(null);
        }
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-cropped`}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Potong PDF"
      description="Crop margin secara manual atau buang margin putih otomatis di setiap halaman."
      action={result ? undefined : (
        <Button
          className="w-full"
          disabled={!file || loadingPreview || (mode === "manual" && (!hasManual || !fits))}
          loading={busy}
          onClick={process}
        >
          Potong PDF
        </Button>
      )}
    >
      {file ? (
        <>
          {loadingPreview ? (
            <Skeleton className="mx-auto aspect-[3/4] w-full max-w-md" />
          ) : preview ? (
            <div>
              <div className="relative mx-auto max-w-md overflow-hidden rounded-md border border-border bg-white">
                <img src={preview} alt="Pratinjau halaman 1" className="w-full" />
                {mode === "manual" && hasManual && fits ? (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute border-2 border-accent-strong"
                    style={{
                      top: `${topPct}%`,
                      right: `${rightPct}%`,
                      bottom: `${bottomPct}%`,
                      left: `${leftPct}%`,
                      boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)",
                    }}
                  />
                ) : null}
              </div>
              <p className="mt-1.5 text-center text-xs text-muted">
                Pratinjau halaman 1 dari {pageCount} halaman
              </p>
            </div>
          ) : null}

          <Segmented<Mode>
            label="Mode pemotongan"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setInfo(null);
            }}
            options={[
              { value: "manual", label: "Margin manual", sub: "Atur 4 sisi" },
              { value: "auto", label: "Otomatis", sub: "Buang margin putih" },
            ]}
          />

          {mode === "manual" ? (
            <>
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="Atas (mm)" htmlFor="crop-top">
                  <Input id="crop-top" type="number" min={0} step={0.5} value={mTop} onChange={(e) => setMTop(e.target.value)} />
                </Field>
                <Field label="Kanan (mm)" htmlFor="crop-right">
                  <Input id="crop-right" type="number" min={0} step={0.5} value={mRight} onChange={(e) => setMRight(e.target.value)} />
                </Field>
                <Field label="Bawah (mm)" htmlFor="crop-bottom">
                  <Input id="crop-bottom" type="number" min={0} step={0.5} value={mBottom} onChange={(e) => setMBottom(e.target.value)} />
                </Field>
                <Field label="Kiri (mm)" htmlFor="crop-left">
                  <Input id="crop-left" type="number" min={0} step={0.5} value={mLeft} onChange={(e) => setMLeft(e.target.value)} />
                </Field>
              </div>
              {hasManual && !fits ? (
                <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
                  Margin terlalu besar - halaman tidak menyisakan area yang cukup.
                </p>
              ) : null}
            </>
          ) : (
            <Field
              label="Jarak aman di sekitar konten (mm)"
              htmlFor="crop-pad"
              hint="Margin putih dihitung per halaman. Halaman yang benar-benar kosong dibiarkan utuh."
            >
              <Input id="crop-pad" type="number" min={0} max={50} step={1} value={padMm} onChange={(e) => setPadMm(e.target.value)} />
            </Field>
          )}

          {progress ? (
            <p role="status" className="font-mono text-xs text-accent-strong">
              {progress}
            </p>
          ) : null}
          {info ? <p className="text-sm text-muted">{info}</p> : null}

          <Field label="Nama berkas keluaran" htmlFor="crop-name">
            <Input id="crop-name" value={name} onChange={(e) => setName(e.target.value)} />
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
          icon={<Crop className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai memotong margin"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
