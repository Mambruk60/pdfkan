import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eraser, SquareDashed, Trash2 } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, IconButton, Input, Select, Skeleton } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile, canvasToDataUrl } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, pageDisplaySize, renderPage } from "../lib/pdf";
import { baseName } from "../lib/utils";

type Box = { id: string; x: number; y: number; w: number; h: number };
type Draft = { x: number; y: number; w: number; h: number } | null;

export default function RedactTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [preview, setPreview] = useState<string | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);
  const [boxes, setBoxes] = useState<Record<number, Box[]>>({});
  const [draft, setDraft] = useState<Draft>(null);
  const [dpi, setDpi] = useState("150");
  const [name, setName] = useState("redacted");
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "redact-pdf", name: "Sensor PDF" });

  useEffect(() => {
    let alive = true;
    if (!file) {
      setPageCount(0);
      setPageNumber(1);
      setBoxes({});
      setDraft(null);
      setPreview(null);
      return;
    }
    setName(`${baseName(file.name)}-redacted`);
    setPageNumber(1);
    setBoxes({});
    setDraft(null);
    loadPdf(file.bytes)
      .then((doc) => {
        if (alive) setPageCount(doc.getPageCount());
      })
      .catch(() => {
        if (alive) setPageCount(0);
      });
    return () => {
      alive = false;
    };
  }, [file]);

  useEffect(() => {
    let alive = true;
    if (!file || pageCount === 0) return;
    setLoadingPage(true);
    renderPage(file.bytes, pageNumber, 1)
      .then((c) => {
        if (alive) setPreview(canvasToDataUrl(c));
      })
      .catch(() => {
        if (alive) setPreview(null);
      })
      .finally(() => {
        if (alive) setLoadingPage(false);
      });
    return () => {
      alive = false;
    };
  }, [file, pageNumber, pageCount]);

  const pctPoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)),
    };
  };

  const addBox = (box: Omit<Box, "id">) => {
    setBoxes((prev) => ({
      ...prev,
      [pageNumber]: [...(prev[pageNumber] ?? []), { id: crypto.randomUUID(), ...box }],
    }));
  };

  const removeBox = (page: number, id: string) => {
    setBoxes((prev) => {
      const next = { ...prev, [page]: (prev[page] ?? []).filter((b) => b.id !== id) };
      if (next[page].length === 0) delete next[page];
      return next;
    });
  };

  const currentBoxes = boxes[pageNumber] ?? [];
  const totalBoxes = Object.values(boxes).reduce((n, list) => n + list.length, 0);

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (totalBoxes === 0) throw new Error("Tandai minimal satu area yang ingin disensor");
      const dpiNum = parseInt(dpi, 10) || 150;
      const src = await loadPdf(file.bytes);
      const out = await PDFDocument.create();
      for (let i = 0; i < pageCount; i++) {
        const list = boxes[i + 1] ?? [];
        if (list.length === 0) {
          const [copied] = await out.copyPages(src, [i]);
          out.addPage(copied);
          continue;
        }
        const disp = pageDisplaySize(src.getPage(i));
        const rendered = await renderPage(file.bytes, i + 1, dpiNum / 72);
        const canvas = document.createElement("canvas");
        canvas.width = rendered.width;
        canvas.height = rendered.height;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(rendered, 0, 0);
        ctx.fillStyle = "#000000";
        for (const b of list) {
          ctx.fillRect(
            (b.x / 100) * canvas.width,
            (b.y / 100) * canvas.height,
            (b.w / 100) * canvas.width,
            (b.h / 100) * canvas.height
          );
        }
        const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/jpeg", 0.92));
        const jpg = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
        const page = out.addPage([disp.width, disp.height]);
        page.drawImage(jpg, { x: 0, y: 0, width: disp.width, height: disp.height });
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-redacted`}.pdf`,
        mime: "application/pdf",
        bytes: await out.save(),
      };
    });

  return (
    <ToolPage
      title="Sensor PDF"
      description="Tutup data sensitif secara permanen dengan kotak hitam. Halaman yang disensor diubah jadi gambar sehingga teks di bawahnya benar-benar hilang."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || totalBoxes === 0} loading={busy} onClick={process}>
          {totalBoxes > 0 ? `Sensor ${totalBoxes} area` : "Sensor area"}
        </Button>
      )}
    >
      {file ? (
        <>
          <div className="flex items-center justify-center gap-3">
            <IconButton
              label="Halaman sebelumnya"
              onClick={() => setPageNumber((n) => Math.max(1, n - 1))}
              disabled={pageNumber <= 1}
            >
              <ChevronLeft className="h-5 w-5" />
            </IconButton>
            <span className="font-mono text-xs text-muted">
              HALAMAN {pageNumber} DARI {pageCount}
            </span>
            <IconButton
              label="Halaman berikutnya"
              onClick={() => setPageNumber((n) => Math.min(pageCount, n + 1))}
              disabled={pageNumber >= pageCount}
            >
              <ChevronRight className="h-5 w-5" />
            </IconButton>
          </div>

          {loadingPage ? (
            <Skeleton className="mx-auto aspect-[3/4] w-full max-w-md" />
          ) : preview ? (
            <div
              className="relative mx-auto w-full max-w-md cursor-crosshair touch-none select-none overflow-hidden rounded-md border border-border bg-white"
              role="button"
              tabIndex={0}
              aria-label="Pratinjau halaman, seret untuk menandai area yang akan disensor atau tekan Enter untuk menambah kotak di tengah"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                const p = pctPoint(e);
                dragRef.current = p;
                setDraft({ x: p.x, y: p.y, w: 0, h: 0 });
              }}
              onPointerMove={(e) => {
                const start = dragRef.current;
                if (!start) return;
                const p = pctPoint(e);
                setDraft({
                  x: Math.min(start.x, p.x),
                  y: Math.min(start.y, p.y),
                  w: Math.abs(p.x - start.x),
                  h: Math.abs(p.y - start.y),
                });
              }}
              onPointerUp={(e) => {
                const start = dragRef.current;
                if (!start) return;
                dragRef.current = null;
                const p = pctPoint(e);
                const rect = {
                  x: Math.min(start.x, p.x),
                  y: Math.min(start.y, p.y),
                  w: Math.abs(p.x - start.x),
                  h: Math.abs(p.y - start.y),
                };
                setDraft(null);
                if (rect.w >= 1.5 && rect.h >= 1.5) addBox(rect);
              }}
              onPointerCancel={() => {
                dragRef.current = null;
                setDraft(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  addBox({ x: 35, y: 42, w: 30, h: 16 });
                }
              }}
            >
              <img src={preview} alt={`Pratinjau halaman ${pageNumber}`} className="w-full pointer-events-none" />
              {currentBoxes.map((b) => (
                <div
                  key={b.id}
                  aria-hidden
                  className="pointer-events-none absolute border border-danger/80 bg-black/80"
                  style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
                />
              ))}
              {draft && draft.w > 0 && draft.h > 0 ? (
                <div
                  aria-hidden
                  className="pointer-events-none absolute border-2 border-danger bg-black/50"
                  style={{ left: `${draft.x}%`, top: `${draft.y}%`, width: `${draft.w}%`, height: `${draft.h}%` }}
                />
              ) : null}
            </div>
          ) : null}

          <p className="text-xs text-muted">
            Seret di pratinjau untuk menandai area yang ingin disensor. Tekan Enter pada pratinjau untuk menambah kotak di
            tengah. Area bisa dihapus lewat daftar di bawah.
          </p>

          {totalBoxes > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {Object.entries(boxes).flatMap(([pageStr, list]) => {
                const page = Number(pageStr);
                return list.map((b, i) => (
                  <span
                    key={b.id}
                    className="flex items-center gap-1 rounded-pill border border-border bg-surface px-3 py-1 text-xs"
                  >
                    Halaman {page} · Area {i + 1}
                    <button
                      type="button"
                      aria-label={`Hapus area sensor ${i + 1} di halaman ${page}`}
                      onClick={() => removeBox(page, b.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted hover:text-danger" />
                    </button>
                  </span>
                ));
              })}
              {currentBoxes.length > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-8 px-2 text-xs"
                  onClick={() =>
                    setBoxes((prev) => {
                      const next = { ...prev };
                      delete next[pageNumber];
                      return next;
                    })
                  }
                >
                  <Eraser className="h-3.5 w-3.5" aria-hidden /> Bersihkan halaman ini
                </Button>
              ) : null}
            </div>
          ) : null}

          <Field label="Kualitas gambar hasil sensor" htmlFor="redact-dpi">
            <Select id="redact-dpi" value={dpi} onChange={(e) => setDpi(e.target.value)}>
              <option value="150">150 DPI (seimbang)</option>
              <option value="200">200 DPI (tajam)</option>
              <option value="300">300 DPI (paling tajam)</option>
            </Select>
          </Field>
          <Field
            label="Nama berkas keluaran"
            htmlFor="redact-name"
            hint="Halaman tanpa sensor tetap utuh sebagai teks; halaman yang disensor menjadi gambar."
          >
            <Input id="redact-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
                setBoxes({});
                setPageNumber(1);
                setPreview(null);
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<SquareDashed className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai menandai area yang perlu disensor"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
