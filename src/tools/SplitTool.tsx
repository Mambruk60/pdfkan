import { useEffect, useState } from "react";
import { Scissors } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { zipSync } from "fflate";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented, Skeleton } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile, canvasToDataUrl } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPages } from "../lib/pdf";
import { baseName } from "../lib/utils";

type Mode = "one" | "separate";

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

export default function SplitTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [mode, setMode] = useState<Mode>("one");
  const [name, setName] = useState("split");
  const [range, setRange] = useState("1-");
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const { busy, result, run, reset } = useProcessor({ id: "split", name: "Split PDF" });

  const pageCount = thumbs.length;

  useEffect(() => {
    let alive = true;
    if (!file) {
      setThumbs([]);
      setSelected(new Set());
      return;
    }
    setName(`${baseName(file.name)}-split`);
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
    const pages = parseRange(range, pageCount);
    if (pages) {
      setSelected(new Set(pages));
      setRangeError(null);
    } else {
      setRangeError("That range is not valid. Use pages like 1, 3-5.");
    }
  };

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      const pages = [...selected].sort((a, b) => a - b);
      if (pages.length === 0) throw new Error("Select at least one page");
      const src = await loadPdf(file.bytes);
      const outName = name.trim() || "split";
      if (mode === "one") {
        const out = await PDFDocument.create();
        const copied = await out.copyPages(
          src,
          pages.map((n) => n - 1)
        );
        copied.forEach((p) => out.addPage(p));
        return { name: `${outName}.pdf`, mime: "application/pdf", bytes: await out.save() };
      }
      const zip: Record<string, Uint8Array> = {};
      for (const n of pages) {
        const out = await PDFDocument.create();
        const [p] = await out.copyPages(src, [n - 1]);
        out.addPage(p);
        zip[`${outName}-${String(n).padStart(3, "0")}.pdf`] = await out.save();
      }
      return { name: `${outName}.zip`, mime: "application/zip", bytes: zipSync(zip) };
    });

  return (
    <ToolPage
      title="Split PDF"
      description="Pick pages visually or by range, then extract them. Everything stays on your device."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || selected.size === 0} loading={busy} onClick={process}>
          {selected.size > 0 ? `Extract ${selected.size} page${selected.size > 1 ? "s" : ""}` : "Extract pages"}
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
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="status" aria-label="Loading page previews">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="aspect-[3/4]" />
              ))}
            </div>
          ) : (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  {selected.size} of {pageCount} selected
                </span>
                <div className="flex gap-3 text-xs">
                  <button className="text-accent-strong" onClick={() => setSelected(new Set(thumbs.map((_, i) => i + 1)))}>
                    Select all
                  </button>
                  <button className="text-muted" onClick={() => setSelected(new Set())}>
                    Clear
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
                      aria-label={`Page ${n}`}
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
            label="Split mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: "one", label: "One document", sub: "Merge selected pages" },
              { value: "separate", label: "Separate files", sub: "One PDF per page (ZIP)" },
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Range selection"
              htmlFor="split-range"
              hint="Commas for pages, dashes for ranges."
              error={rangeError ?? undefined}
            >
              <div className="flex gap-2">
                <Input id="split-range" value={range} onChange={(e) => setRange(e.target.value)} placeholder="e.g. 1, 3-5" />
                <Button variant="secondary" onClick={applyRange}>
                  Apply
                </Button>
              </div>
            </Field>
            <Field label="Output filename" htmlFor="split-name">
              <Input id="split-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          </div>
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                setSelected(new Set(thumbs.map((_, i) => i + 1)));
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Scissors className="h-6 w-6" />}
          title="Select PDF file"
          hint="Tap to start splitting"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
