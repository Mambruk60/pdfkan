import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eraser, PenTool, Trash2, Upload } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, IconButton, Input, Segmented, Skeleton } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPage } from "../lib/pdf";
import { deleteSignature, listSignatures, saveSignature, type SavedSignature } from "../lib/signatures";
import { baseName } from "../lib/utils";

type Placement = { id: string; page: number; xPct: number; yPct: number; wPct: number };
type Source = "draw" | "upload" | "saved";

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** A small ink pad. Exports a transparent PNG data URL. */
function DrawPad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const c = ref.current!;
    c.width = 640;
    c.height = 200;
    const ctx = c.getContext("2d")!;
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--color-text").trim() || "#101613";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
  }, []);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) };
  };

  return (
    <div>
      <canvas
        ref={ref}
        className="h-40 w-full touch-none rounded-md border border-dashed border-input bg-bg"
        aria-label="Draw your signature"
        onPointerDown={(e) => {
          const c = ref.current!;
          c.setPointerCapture(e.pointerId);
          drawing.current = true;
          const ctx = c.getContext("2d")!;
          const p = point(e);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = ref.current!.getContext("2d")!;
          const p = point(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }}
        onPointerUp={() => {
          drawing.current = false;
          onChange(ref.current!.toDataURL("image/png"));
        }}
      />
      <div className="mt-2 flex justify-end">
        <Button
          variant="ghost"
          onClick={() => {
            const c = ref.current!;
            c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
            onChange(null);
          }}
        >
          <Eraser className="h-4 w-4" aria-hidden /> Bersihkan
        </Button>
      </div>
    </div>
  );
}

export default function SignatureTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [source, setSource] = useState<Source>("draw");
  const [saved, setSaved] = useState<SavedSignature[]>([]);
  const [name, setName] = useState("signed");
  const [remember, setRemember] = useState(true);
  const uploadRef = useRef<HTMLInputElement>(null);
  const { busy, result, run, reset } = useProcessor({ id: "signature", name: "Tanda Tangan" });

  useEffect(() => {
    if (!file) {
      setPageCount(0);
      setPreview(null);
      return;
    }
    setName(`${baseName(file.name)}-signed`);
    loadPdf(file.bytes)
      .then((doc) => setPageCount(doc.getPageCount()))
      .catch(() => setPageCount(0));
  }, [file]);

  useEffect(() => {
    if (!file || pageCount === 0) return;
    let alive = true;
    setLoadingPage(true);
    renderPage(file.bytes, pageNumber, 1)
      .then((c) => alive && setPreview(c.toDataURL("image/png")))
      .catch(() => alive && setPreview(null))
      .finally(() => alive && setLoadingPage(false));
    return () => {
      alive = false;
    };
  }, [file, pageNumber, pageCount]);

  useEffect(() => {
    listSignatures().then(setSaved).catch(() => {});
  }, [source]);

  const uploadSignature = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const bitmap = await createImageBitmap(f);
    const c = document.createElement("canvas");
    c.width = bitmap.width;
    c.height = bitmap.height;
    c.getContext("2d")!.drawImage(bitmap, 0, 0);
    setSignature(c.toDataURL("image/png"));
  };

  const place = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!signature) return;
    const r = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - r.left) / r.width) * 100;
    const yPct = ((e.clientY - r.top) / r.height) * 100;
    setPlacements((p) => [...p, { id: crypto.randomUUID(), page: pageNumber, xPct, yPct, wPct: 22 }]);
  };

  const apply = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (!signature) throw new Error("Gambar, unggah, atau pilih tanda tangan dulu");
      if (placements.length === 0) throw new Error("Ketuk pratinjau halaman untuk menempatkan tanda tangan");
      const doc = await loadPdf(file.bytes);
      const img = await doc.embedPng(base64ToBytes(signature.split(",")[1]));
      for (const pl of placements) {
        const page = doc.getPage(pl.page - 1);
        const { width: pw, height: ph } = page.getSize();
        const w = (pl.wPct / 100) * pw;
        const h = w * (img.height / img.width);
        page.drawImage(img, {
          x: (pl.xPct / 100) * pw - w / 2,
          y: ph - (pl.yPct / 100) * ph - h / 2,
          width: w,
          height: h,
        });
      }
      if (remember && source !== "saved") await saveSignature(signature);
      return { name: `${name.trim() || "signed"}.pdf`, mime: "application/pdf", bytes: await doc.save() };
    });

  return (
    <ToolPage
      title="Tanda Tangan"
      description="Gambar atau unggah tanda tangan, ketuk tempatnya, lalu simpan PDF yang sudah ditandatangani."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={apply}>
          Tandatangani &amp; simpan
        </Button>
      )}
    >
      {file ? (
        <>
          <p className="text-[11px] font-semibold naikpercase tracking-wider text-muted">
            {pageCount} page{pageCount === 1 ? "" : "s"} · tap the preview to place
          </p>

          <div className="flex items-center justify-center gap-3">
            <IconButton label="Halaman sebelumnya" onClick={() => setPageNumber((n) => Math.max(1, n - 1))} disabled={pageNumber <= 1}>
              <ChevronLeft className="h-5 w-5" />
            </IconButton>
            <span className="font-mono text-xs text-muted">
              HALAMAN {pageNumber} DARI {pageCount}
            </span>
            <IconButton label="Halaman berikutnya" onClick={() => setPageNumber((n) => Math.min(pageCount, n + 1))} disabled={pageNumber >= pageCount}>
              <ChevronRight className="h-5 w-5" />
            </IconButton>
          </div>

          {loadingPage ? (
            <Skeleton className="mx-auto aspect-[3/4] w-full max-w-md" />
          ) : preview ? (
            <div
              className="relative mx-auto max-w-md cursor-crosshair overflow-hidden rounded-md border border-border"
              onClick={place}
              role="button"
              tabIndex={0}
              aria-label="Pratinjau halaman, ketuk untuk menempatkan tanda tangan"
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && signature) {
                  e.preventDefault();
                  setPlacements((p) => [...p, { id: crypto.randomUUID(), page: pageNumber, xPct: 50, yPct: 50, wPct: 22 }]);
                }
              }}
            >
              <img src={preview} alt={`Pratinjau halaman ${pageNumber}`} className="w-full" />
              {placements
                .filter((p) => p.page === pageNumber)
                .map((p) => (
                  <img
                    key={p.id}
                    src={signature ?? undefined}
                    alt=""
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 opacity-80"
                    style={{ left: `${p.xPct}%`, top: `${p.yPct}%`, width: `${p.wPct}%` }}
                  />
                ))}
            </div>
          ) : null}

          {placements.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {placements.map((p) => (
                <span key={p.id} className="flex items-center gap-1 rounded-pill border border-border bg-surface px-3 py-1 text-xs">
                  Halaman {p.page}
                  <button aria-label={`Hapus penempatan di halaman ${p.page}`} onClick={() => setPlacements((all) => all.filter((x) => x.id !== p.id))}>
                    <Trash2 className="h-3.5 w-3.5 text-muted hover:text-danger" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <Segmented<Source>
            label="Sumber tanda tangan"
            value={source}
            onChange={setSource}
            options={[
              { value: "draw", label: "Gambar" },
              { value: "upload", label: "Unggah" },
              { value: "saved", label: `Tersimpan (${saved.length})` },
            ]}
          />

          {source === "draw" ? <DrawPad onChange={setSignature} /> : null}

          {source === "upload" ? (
            <div>
              <input
                ref={uploadRef}
                type="file"
                accept="image/png,image/jpeg"
                className="hidden"
                onChange={(e) => uploadSignature(Array.from(e.target.files ?? []))}
              />
              <Button variant="secondary" className="w-full" onClick={() => uploadRef.current?.click()}>
                <Upload className="h-4 w-4" aria-hidden /> Unggah gambar tanda tangan
              </Button>
            </div>
          ) : null}

          {source === "saved" ? (
            saved.length === 0 ? (
              <p className="text-sm text-muted">Belum ada yang tersimpan. Gambar satu, nanti disimpan untuk lain kali.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {saved.map((s) => (
                  <li key={s.id} className="group relative rounded-md border border-border bg-white p-2">
                    <button className="block w-full" onClick={() => setSignature(s.dataUrl)} aria-label="Pakai tanda tangan tersimpan">
                      <img src={s.dataUrl} alt="" className="h-16 w-full object-contain" />
                    </button>
                    <IconButton
                      label="Hapus tanda tangan tersimpan"
                      className="absolute right-0 top-0 h-7 w-7 bg-bg/80"
                      onClick={async () => {
                        await deleteSignature(s.id);
                        setSaved((all) => all.filter((x) => x.id !== s.id));
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {signature ? (
            <div className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-2.5">
              <span className="text-xs text-muted">Tanda tangan aktif</span>
              <img src={signature} alt="Pratinjau tanda tangan aktif" className="h-10 object-contain" />
            </div>
          ) : null}

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-accent-strong" />
            Ingat tanda tangan ini untuk lain kali
          </label>

          <Field label="Nama berkas keluaran" htmlFor="sig-name">
            <Input id="sig-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>

          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); setPlacements([]); setPageNumber(1); setPreview(null); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<PenTool className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk membuka dokumen yang mau ditandatangani"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
