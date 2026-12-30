import { useEffect, useState } from "react";
import { FileMinus, ScanLine } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Skeleton } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile, canvasToDataUrl } from "./shared";
import { useProcessor } from "./useProcessor";
import { detectBlankPages, loadPdf, renderPages } from "../lib/pdf";
import { baseName } from "../lib/utils";

/** "1, 3-5" -> [1,3,4,5]; null when the input is invalid. */
function parseRange(input: string, max: number): number[] | null {
  const out = new Set<number>();
  for (const part of input.split(",")) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = Math.max(1, parseInt(m[1], 10));
      const b = Math.min(max, parseInt(m[2], 10));
      if (a > b) return null;
      for (let i = a; i <= b; i++) out.add(i);
    } else if (/^\d+$/.test(p)) {
      const n = parseInt(p, 10);
      if (n < 1 || n > max) return null;
      out.add(n);
    } else {
      return null;
    }
  }
  return out.size > 0 ? [...out].sort((a, b) => a - b) : null;
}

export default function DeletePagesTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [pageCount, setPageCount] = useState(0);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [range, setRange] = useState("");
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [autoInfo, setAutoInfo] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<string | null>(null);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [name, setName] = useState("deleted");
  const { busy, result, run, reset } = useProcessor({ id: "delete-pages", name: "Hapus Halaman" });

  useEffect(() => {
    let alive = true;
    if (!file) {
      setPageCount(0);
      setThumbs([]);
      setSelected(new Set());
      setRange("");
      setAutoInfo(null);
      return;
    }
    setName(`${baseName(file.name)}-deleted`);
    setLoadingThumbs(true);
    setSelected(new Set());
    setRange("");
    setRangeError(null);
    setAutoInfo(null);
    (async () => {
      const doc = await loadPdf(file.bytes);
      const total = doc.getPageCount();
      const pages = Array.from({ length: Math.min(total, 60) }, (_, i) => i + 1);
      const canvases = await renderPages(file.bytes, pages, 0.45);
      if (!alive) return;
      setPageCount(total);
      setThumbs(canvases.map(canvasToDataUrl));
      setLoadingThumbs(false);
    })().catch(() => {
      if (alive) setLoadingThumbs(false);
    });
    return () => {
      alive = false;
    };
  }, [file]);

  const toggle = (n: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  const applyRange = () => {
    const pages = parseRange(range, pageCount);
    if (!pages) {
      setRangeError("Rentang tidak valid. Gunakan format seperti 1, 3-5.");
      return;
    }
    setSelected(new Set(pages));
    setRangeError(null);
  };

  const findBlank = async () => {
    if (!file || scanning) return;
    setScanning(true);
    setAutoInfo(null);
    setRangeError(null);
    try {
      const blanks = await detectBlankPages(file.bytes, (done, total) =>
        setScanProgress(`Memeriksa halaman ${done} dari ${total}...`)
      );
      if (blanks.length === 0) {
        setAutoInfo("Tidak ada halaman kosong yang terdeteksi.");
      } else {
        setSelected((prev) => new Set([...prev, ...blanks]));
        setAutoInfo(`${blanks.length} halaman kosong ditandai untuk dihapus.`);
      }
    } catch (e) {
      setAutoInfo(e instanceof Error ? e.message : "Gagal memeriksa halaman kosong");
    } finally {
      setScanning(false);
      setScanProgress(null);
    }
  };

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (selected.size === 0) throw new Error("Pilih minimal satu halaman untuk dihapus");
      if (selected.size >= pageCount) throw new Error("Minimal satu halaman harus tersisa");
      const src = await loadPdf(file.bytes);
      const keep = Array.from({ length: pageCount }, (_, i) => i).filter((i) => !selected.has(i + 1));
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, keep);
      copied.forEach((p) => out.addPage(p));
      return {
        name: `${name.trim() || `${baseName(file.name)}-deleted`}.pdf`,
        mime: "application/pdf",
        bytes: await out.save(),
      };
    });

  const remaining = pageCount - selected.size;

  return (
    <ToolPage
      title="Hapus Halaman"
      description="Tandai halaman yang tidak diperlukan lalu buang dari PDF. Bisa juga cari halaman kosong otomatis."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || selected.size === 0 || remaining < 1} loading={busy} onClick={process}>
          {selected.size > 0 ? `Hapus ${selected.size} halaman` : "Hapus halaman"}
        </Button>
      )}
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
            meta={pageCount > 0 ? `${pageCount} halaman` : undefined}
            onRemove={() => {
              resetFile();
              reset();
            }}
          />
          {loadingThumbs ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="status" aria-label="Memuat pratinjau halaman">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="aspect-[3/4]" />
              ))}
            </div>
          ) : (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  {selected.size} dari {pageCount} akan dihapus &middot; sisa {remaining}
                </span>
                <div className="flex gap-3 text-xs">
                  <button
                    className="text-muted"
                    onClick={() => setSelected(new Set())}
                  >
                    Bersihkan
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {thumbs.map((t, i) => {
                  const n = i + 1;
                  const on = selected.has(n);
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => toggle(n)}
                      aria-pressed={on}
                      aria-label={`Halaman ${n}`}
                      className={
                        "relative overflow-hidden rounded-sm border-2 bg-white transition " +
                        (on ? "border-danger opacity-60" : "border-border")
                      }
                    >
                      <img src={t} alt="" className="w-full" />
                      <span
                        className={
                          "absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold " +
                          (on ? "bg-danger text-white" : "bg-surface text-muted")
                        }
                      >
                        {n}
                      </span>
                    </button>
                  );
                })}
              </div>
              {pageCount > thumbs.length ? (
                <p className="mt-2 text-xs text-muted">
                  Pratinjau menampilkan {thumbs.length} halaman pertama. Gunakan rentang untuk halaman lainnya.
                </p>
              ) : null}
            </div>
          )}
          {remaining < 1 && selected.size > 0 ? (
            <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
              Minimal satu halaman harus tersisa.
            </p>
          ) : null}
          <Field label="Hapus berdasarkan rentang" htmlFor="del-range" hint="Contoh: 1, 3-5" error={rangeError ?? undefined}>
            <div className="flex gap-2">
              <Input
                id="del-range"
                value={range}
                onChange={(e) => setRange(e.target.value)}
                placeholder="1, 3-5"
              />
              <Button type="button" variant="secondary" className="flex-none" onClick={applyRange}>
                Terapkan
              </Button>
            </div>
          </Field>
          <div className="rounded-lg border border-border bg-surface p-3">
            <Button type="button" variant="secondary" className="w-full" loading={scanning} onClick={findBlank}>
              <ScanLine className="h-4 w-4" aria-hidden /> Cari halaman kosong otomatis
            </Button>
            {scanProgress ? (
              <p role="status" className="mt-2 font-mono text-xs text-accent-strong">
                {scanProgress}
              </p>
            ) : null}
            {autoInfo ? <p className="mt-2 text-xs text-muted">{autoInfo}</p> : null}
          </div>
          <Field label="Nama berkas keluaran" htmlFor="del-name">
            <Input id="del-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
                setThumbs([]);
                setSelected(new Set());
                setPageCount(0);
                setAutoInfo(null);
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<FileMinus className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk memilih halaman yang akan dihapus"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
