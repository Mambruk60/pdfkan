import { useEffect, useState } from "react";
import { Scissors } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { zipSync } from "fflate";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Pill, Segmented, Skeleton } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile, canvasToDataUrl } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPages } from "../lib/pdf";
import { baseName, parsePageRange } from "../lib/utils";

type Mode = "one" | "separate" | "chunks" | "size";

export default function SplitTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [mode, setMode] = useState<Mode>("one");
  const [chunkSize, setChunkSize] = useState("5");
  const [sizeKB, setSizeKB] = useState("500");
  const [info, setInfo] = useState<string | null>(null);
  const [name, setName] = useState("split");
  const [range, setRange] = useState("1-");
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const { busy, result, run, reset } = useProcessor({ id: "split", name: "Pisah PDF" });

  const pageCount = thumbs.length;

  useEffect(() => {
    let alive = true;
    if (!file) {
      setThumbs([]);
      setSelected(new Set());
      setInfo(null);
      return;
    }
    setName(`${baseName(file.name)}-split`);
    setInfo(null);
    setLoadingThumbs(true);
    (async () => {
      const doc = await loadPdf(file.bytes);
      const total = doc.getPageCount();
      const pages = Array.from({ length: Math.min(total, 60) }, (_, i) => i + 1);
      const canvases = await renderPages(file.bytes, pages, 0.45);
      if (!alive) return;
      setThumbs(canvases.map(canvasToDataUrl));
      setSelected(new Set(pages));
      setRange(`1-${total}`);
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
    const pages = parsePageRange(range, pageCount);
    if (pages) {
      setSelected(new Set(pages));
      setRangeError(null);
    } else {
      setRangeError("Rentang tidak valid. Gunakan format seperti 1, 3-5.");
    }
  };

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const pages = [...selected].sort((a, b) => a - b);
      if (pages.length === 0) throw new Error("Pilih minimal satu halaman");
      const src = await loadPdf(file.bytes);
      const outName = name.trim() || "split";
      const buildSubset = async (indices: number[]) => {
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, indices);
        copied.forEach((p) => out.addPage(p));
        return out.save();
      };
      setInfo(null);
      if (mode === "one") {
        const bytes = await buildSubset(pages.map((n) => n - 1));
        return { name: `${outName}.pdf`, mime: "application/pdf", bytes };
      }
      if (mode === "separate") {
        const zip: Record<string, Uint8Array> = {};
        for (const n of pages) {
          zip[`${outName}-${String(n).padStart(3, "0")}.pdf`] = await buildSubset([n - 1]);
        }
        return { name: `${outName}.zip`, mime: "application/zip", bytes: zipSync(zip) };
      }
      const parts: Uint8Array[] = [];
      if (mode === "chunks") {
        const per = Math.max(1, parseInt(chunkSize, 10) || 5);
        for (let i = 0; i < pages.length; i += per) {
          parts.push(await buildSubset(pages.slice(i, i + per).map((n) => n - 1)));
        }
        setInfo(`${parts.length} bagian dibuat (${per} halaman per berkas).`);
        if (parts.length === 1) {
          return { name: `${outName}.pdf`, mime: "application/pdf", bytes: parts[0] };
        }
        const zip: Record<string, Uint8Array> = {};
        parts.forEach((b, i) => {
          zip[`${outName}-${String(i + 1).padStart(2, "0")}.pdf`] = b;
        });
        return { name: `${outName}-parts.zip`, mime: "application/zip", bytes: zipSync(zip) };
      }
      // mode === "size": greedy packing measured against the real saved size.
      const kb = parseFloat(sizeKB.replace(",", "."));
      if (!Number.isFinite(kb) || kb <= 0) throw new Error("Target ukuran tidak valid");
      const targetBytes = Math.round(kb * 1024);
      let current: number[] = [];
      let currentBytes: Uint8Array | null = null;
      for (const n of pages) {
        current.push(n - 1);
        let bytes = await buildSubset(current);
        if (bytes.byteLength > targetBytes && current.length > 1) {
          const last = current.pop()!;
          parts.push(await buildSubset(current));
          current = [last];
          bytes = await buildSubset(current);
        }
        currentBytes = bytes;
      }
      if (current.length > 0 && currentBytes) parts.push(currentBytes);
      const oversized = parts.filter((b) => b.byteLength > targetBytes).length;
      setInfo(
        `${parts.length} bagian dibuat${oversized > 0 ? ` · ${oversized} halaman melebihi target dan disimpan sendiri` : ""}.`
      );
      if (parts.length === 1) {
        return { name: `${outName}.pdf`, mime: "application/pdf", bytes: parts[0] };
      }
      const zip: Record<string, Uint8Array> = {};
      parts.forEach((b, i) => {
        zip[`${outName}-${String(i + 1).padStart(2, "0")}.pdf`] = b;
      });
      return { name: `${outName}-size.zip`, mime: "application/zip", bytes: zipSync(zip) };
    });

  return (
    <ToolPage
      title="Pisah PDF"
      description="Pilih halaman secara visual atau lewat rentang, lalu ekstrak. Semuanya tetap di perangkatmu."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || selected.size === 0} loading={busy} onClick={process}>
          {selected.size > 0 ? `Ekstrak ${selected.size} halaman` : "Ekstrak halaman"}
        </Button>
      )}
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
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
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  {selected.size} dari {pageCount} dipilih
                </span>
                <div className="flex gap-3 text-xs">
                  <button className="text-accent-strong" onClick={() => setSelected(new Set(thumbs.map((_, i) => i + 1)))}>
                    Pilih semua
                  </button>
                  <button className="text-muted" onClick={() => setSelected(new Set())}>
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
                        (on ? "border-accent-strong" : "border-border opacity-50")
                      }
                    >
                      <img src={t} alt="" className="w-full" />
                      <span
                        className={
                          "absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold " +
                          (on ? "bg-accent-strong text-on-accent" : "bg-surface text-muted")
                        }
                      >
                        {n}
                      </span>
                    </button>
                  );
                })}
              </div>
              {pageCount < 1 ? null : null}
            </div>
          )}
          <Segmented<Mode>
            label="Mode pemisahan"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setInfo(null);
            }}
            options={[
              { value: "one", label: "Satu dokumen", sub: "Gabung halaman terpilih" },
              { value: "separate", label: "Berkas terpisah", sub: "Satu PDF per halaman (ZIP)" },
              { value: "chunks", label: "Per N halaman", sub: "Beberapa bagian (ZIP)" },
              { value: "size", label: "Per ukuran", sub: "Target KB per berkas" },
            ]}
          />
          {mode === "chunks" ? (
            <Field
              label="Halaman per berkas"
              htmlFor="split-chunk"
              hint="Halaman terpilih dibagi berurutan menjadi beberapa PDF."
            >
              <Input
                id="split-chunk"
                type="number"
                min={1}
                max={500}
                value={chunkSize}
                onChange={(e) => setChunkSize(e.target.value)}
              />
            </Field>
          ) : null}
          {mode === "size" ? (
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Preset target">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Preset target ukuran">
                  {[200, 500, 900].map((kb) => (
                    <Pill
                      key={kb}
                      active={parseFloat(sizeKB.replace(",", ".")) === kb}
                      onClick={() => setSizeKB(String(kb))}
                    >
                      {kb} KB
                    </Pill>
                  ))}
                </div>
              </Field>
              <Field label="Target ukuran per berkas (KB)" htmlFor="split-size-kb">
                <Input
                  id="split-size-kb"
                  type="number"
                  min={10}
                  step={10}
                  value={sizeKB}
                  onChange={(e) => setSizeKB(e.target.value)}
                />
              </Field>
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Rentang halaman"
              htmlFor="split-range"
              hint="Pisah dengan koma, rentang dengan tanda hubung."
              error={rangeError ?? undefined}
            >
              <div className="flex gap-2">
                <Input id="split-range" value={range} onChange={(e) => setRange(e.target.value)} placeholder="mis. 1, 3-5" />
                <Button variant="secondary" onClick={applyRange}>
                  Terapkan
                </Button>
              </div>
            </Field>
            <Field label="Nama berkas keluaran" htmlFor="split-name">
              <Input id="split-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          </div>
          {info ? <p className="text-sm text-muted">{info}</p> : null}
          {result ? (
            <ResultCard
              result={result}
              onReset={() => { reset(); resetFile(); setThumbs([]); setSelected(new Set()); setInfo(null); }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Scissors className="h-6 w-6" />}
          title="Pilih berkas PDF"
          hint="Ketuk untuk mulai memisah"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
