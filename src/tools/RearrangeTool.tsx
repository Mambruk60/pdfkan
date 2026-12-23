import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, LayoutGrid } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Skeleton } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile, canvasToDataUrl } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPages } from "../lib/pdf";
import { baseName } from "../lib/utils";

export default function RearrangeTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [name, setName] = useState("rearranged");
  const [loading, setLoading] = useState(false);
  const { busy, result, run, reset } = useProcessor({ id: "rearrange", name: "Susun Ulang PDF" });

  useEffect(() => {
    let alive = true;
    if (!file) {
      setThumbs([]);
      setOrder([]);
      return;
    }
    setName(`${baseName(file.name)}-rearranged`);
    setLoading(true);
    (async () => {
      const doc = await loadPdf(file.bytes);
      const pages = Array.from({ length: Math.min(doc.getPageCount(), 60) }, (_, i) => i + 1);
      const canvases = await renderPages(file.bytes, pages, 0.45);
      if (!alive) return;
      setThumbs(canvases.map(canvasToDataUrl));
      setOrder(pages);
      setLoading(false);
    })().catch(() => {
      if (alive) setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [file]);

  const move = (index: number, dir: -1 | 1) => {
    setOrder((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const moveTo = (from: number, to: number) => {
    setOrder((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const apply = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const src = await loadPdf(file.bytes);
      const out = await PDFDocument.create();
      const copied = await out.copyPages(
        src,
        order.map((n) => n - 1)
      );
      copied.forEach((p) => out.addPage(p));
      return {
        name: `${name.trim() || "rearranged"}.pdf`,
        mime: "application/pdf",
        bytes: await out.save(),
      };
    });

  const changed = order.some((n, i) => n !== i + 1);

  return (
    <ToolPage
      title="Susun Ulang PDF"
      description="Susun halaman dalam urutan baru. Ketuk panah untuk memindahkan halaman."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || !changed} loading={busy} onClick={apply}>
          Simpan urutan baru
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
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {order.map((n, i) => (
                <div
                  key={n}
                  draggable
                  onDragStart={() => setDragIndex(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== i) moveTo(dragIndex, i);
                    setDragIndex(null);
                  }}
                  className={`overflow-hidden rounded-sm border border-border bg-white ${dragIndex === i ? "opacity-50" : ""}`}
                >
                  <div className="relative">
                    <img src={thumbs[n - 1]} alt={`Page ${n}, position ${i + 1}`} className="w-full" />
                    <span className="absolute left-1 top-1 rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                      {i + 1}
                    </span>
                  </div>
                  <div className="flex border-t border-border">
                    <button
                      type="button"
                      className="flex h-7 flex-1 items-center justify-center text-muted disabled:opacity-30"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      aria-label={`Pindahkan halaman ${n} ke depan`}
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className="flex h-7 flex-1 items-center justify-center border-l border-border text-muted disabled:opacity-30"
                      onClick={() => move(i, 1)}
                      disabled={i === order.length - 1}
                      aria-label={`Pindahkan halaman ${n} ke belakang`}
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Field label="Nama berkas keluaran" htmlFor="rearrange-name">
            <Input id="rearrange-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); setThumbs([]); setOrder([]); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<LayoutGrid className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai menyusun"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
