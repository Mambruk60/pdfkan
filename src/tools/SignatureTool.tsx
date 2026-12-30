import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eraser, PenTool, Trash2, Upload } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, IconButton, Input, Segmented, Skeleton } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPage } from "../lib/pdf";
import { deleteSignature, listSignatures, saveSignature, type SavedSignature } from "../lib/signatures";
import { baseName, cx } from "../lib/utils";

type Placement = { id: string; page: number; xPct: number; yPct: number; wPct: number };
type Source = "draw" | "upload" | "saved";

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const WHITE = 236;

/**
 * Trims empty margins of a signature image. Transparent drawings and photos
 * of ink on white paper both work: near-white paper is made transparent, so
 * an uploaded signature does not carry a white box onto the page.
 */
async function autoCrop(dataUrl: string): Promise<string> {
  const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const c = document.createElement("canvas");
  c.width = bitmap.width;
  c.height = bitmap.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0);
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  const isInk = (i: number) => data[i + 3] > 12 && (data[i] < WHITE || data[i + 1] < WHITE || data[i + 2] < WHITE);
  let minX = c.width,
    minY = c.height,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (isInk((y * c.width + x) * 4)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return dataUrl;
  const pad = 4;
  const out = document.createElement("canvas");
  out.width = maxX - minX + 1 + pad * 2;
  out.height = maxY - minY + 1 + pad * 2;
  const octx = out.getContext("2d")!;
  octx.drawImage(c, -(minX - pad), -(minY - pad));
  const cropped = octx.getImageData(0, 0, out.width, out.height);
  const cd = cropped.data;
  for (let i = 0; i < cd.length; i += 4) {
    if (cd[i + 3] > 0 && cd[i] >= WHITE && cd[i + 1] >= WHITE && cd[i + 2] >= WHITE) cd[i + 3] = 0;
  }
  octx.putImageData(cropped, 0, 0);
  return out.toDataURL("image/png");
}

const clampPct = (v: number) => Math.min(98, Math.max(2, v));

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
        aria-label="Area gambar tanda tangan"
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
          void autoCrop(ref.current!.toDataURL("image/png")).then(onChange);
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

type DragState = { id: string; startX: number; startY: number; origX: number; origY: number };

export default function SignatureTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [source, setSource] = useState<Source>("draw");
  const [saved, setSaved] = useState<SavedSignature[]>([]);
  const [name, setName] = useState("signed");
  const [remember, setRemember] = useState(true);
  const [sigWidth, setSigWidth] = useState(22);
  const uploadRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "signature", name: "Tanda Tangan" });

  useEffect(() => {
    if (!file) {
      setPageCount(0);
      setPreview(null);
      setPlacements([]);
      setSelectedId(null);
      return;
    }
    setName(`${baseName(file.name)}-signed`);
    setPageNumber(1);
    setPlacements([]);
    setSelectedId(null);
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
    setSignature(await autoCrop(c.toDataURL("image/png")));
  };

  const addPlacement = (xPct: number, yPct: number) => {
    if (!signature) return;
    const id = crypto.randomUUID();
    setPlacements((p) => [...p, { id, page: pageNumber, xPct, yPct, wPct: sigWidth }]);
    setSelectedId(id);
  };

  const place = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!signature) return;
    const r = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - r.left) / r.width) * 100;
    const yPct = ((e.clientY - r.top) / r.height) * 100;
    addPlacement(xPct, yPct);
  };

  const updatePlacement = (id: string, patch: Partial<Placement>) =>
    setPlacements((all) => all.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const removePlacement = (id: string) => {
    setPlacements((all) => all.filter((p) => p.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
  };

  const onPlacementDown = (e: React.PointerEvent<HTMLButtonElement>, p: Placement) => {
    e.stopPropagation();
    setSelectedId(p.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: p.id, startX: e.clientX, startY: e.clientY, origX: p.xPct, origY: p.yPct };
  };

  const onPlacementMove = (e: React.PointerEvent<HTMLButtonElement>, p: Placement) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== p.id) return;
    const rect = previewRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = ((e.clientX - drag.startX) / rect.width) * 100;
    const dy = ((e.clientY - drag.startY) / rect.height) * 100;
    updatePlacement(p.id, { xPct: clampPct(drag.origX + dx), yPct: clampPct(drag.origY + dy) });
  };

  const onPlacementUp = (p: Placement) => {
    if (dragRef.current?.id === p.id) dragRef.current = null;
  };

  const onPlacementKey = (e: React.KeyboardEvent<HTMLButtonElement>, p: Placement) => {
    const step = e.shiftKey ? 5 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[e.key];
    if (move) {
      e.preventDefault();
      e.stopPropagation();
      setSelectedId(p.id);
      updatePlacement(p.id, { xPct: clampPct(p.xPct + move[0]), yPct: clampPct(p.yPct + move[1]) });
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      e.stopPropagation();
      removePlacement(p.id);
    }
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
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {pageCount} halaman · ketuk pratinjau untuk menempatkan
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
              ref={previewRef}
              data-testid="sig-preview"
              className="relative mx-auto max-w-md cursor-crosshair select-none overflow-hidden rounded-md border border-border"
              onClick={place}
            >
              <img src={preview} alt={`Pratinjau halaman ${pageNumber}`} className="pointer-events-none w-full" />
              {placements
                .filter((p) => p.page === pageNumber)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Tanda tangan di halaman ${p.page}${selectedId === p.id ? " (terpilih)" : ""}`}
                    aria-pressed={selectedId === p.id}
                    title="Seret untuk memindahkan. Tombol panah menggeser, Delete menghapus."
                    className={cx(
                      "absolute -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-sm opacity-80 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-focus",
                      selectedId === p.id && "opacity-100 ring-2 ring-accent-strong ring-offset-1 ring-offset-white"
                    )}
                    style={{ left: `${p.xPct}%`, top: `${p.yPct}%`, width: `${p.wPct}%` }}
                    onPointerDown={(e) => onPlacementDown(e, p)}
                    onPointerMove={(e) => onPlacementMove(e, p)}
                    onPointerUp={() => onPlacementUp(p)}
                    onPointerCancel={() => onPlacementUp(p)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(p.id);
                    }}
                    onKeyDown={(e) => onPlacementKey(e, p)}
                  >
                    <img src={signature ?? undefined} alt="" draggable={false} className="pointer-events-none w-full" />
                  </button>
                ))}
            </div>
          ) : null}

          <div className="flex justify-center">
            <Button variant="secondary" onClick={() => addPlacement(50, 50)} disabled={!signature}>
              Tempatkan di tengah halaman
            </Button>
          </div>
          {placements.length > 0 ? (
            <p className="text-center text-xs text-muted">
              Seret tanda tangan di pratinjau untuk memindahkan. Dengan keyboard: tombol panah menggeser, Delete menghapus.
            </p>
          ) : null}

          {placements.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {placements.map((p) => (
                <span
                  key={p.id}
                  className={cx(
                    "flex items-center gap-1 rounded-pill border bg-surface pl-3 pr-1 text-xs",
                    selectedId === p.id ? "border-accent-strong" : "border-border"
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={selectedId === p.id}
                    className="py-1"
                    onClick={() => {
                      setSelectedId(p.id);
                      setPageNumber(p.page);
                    }}
                  >
                    Halaman {p.page}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus penempatan di halaman ${p.page}`}
                    className="grid h-6 w-6 place-items-center rounded-full"
                    onClick={() => removePlacement(p.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted hover:text-danger" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <Field label={`Ukuran tanda tangan - ${sigWidth}% lebar halaman`} htmlFor="sig-size">
            <input
              id="sig-size"
              type="range"
              min={8}
              max={50}
              step={1}
              value={sigWidth}
              onChange={(e) => {
                const v = Number(e.target.value);
                setSigWidth(v);
                setPlacements((all) => all.map((p) => ({ ...p, wPct: v })));
              }}
              className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-2 accent-accent-strong"
            />
          </Field>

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
                accept="image/png,image/jpeg,image/webp"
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

          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); setPlacements([]); setSelectedId(null); setPageNumber(1); setPreview(null); }} /> : null}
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
