import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Layers } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, IconButton, Input } from "../components/ui";
import { FileCard, ResultCard, ToolPage } from "./shared";
import { useToast } from "../components/Toast";
import { useProcessor } from "./useProcessor";
import { loadPdf } from "../lib/pdf";
import { formatBytes, readFileAsArrayBuffer } from "../lib/utils";

type Item = { id: string; name: string; bytes: ArrayBuffer; pages: number; size: number };

export default function MergeTool() {
  const [files, setFiles] = useState<Item[]>([]);
  const [name, setName] = useState("merged");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const toast = useToast();
  const { busy, result, run, reset } = useProcessor({ id: "merge", name: "Merge PDF" });

  const add = async (list: File[]) => {
    const next: Item[] = [];
    const skipped: string[] = [];
    for (const f of list) {
      const bytes = await readFileAsArrayBuffer(f);
      try {
        const doc = await loadPdf(bytes);
        next.push({ id: crypto.randomUUID(), name: f.name, bytes, pages: doc.getPageCount(), size: f.size });
      } catch {
        skipped.push(f.name);
      }
    }
    setFiles((prev) => [...prev, ...next]);
    if (skipped.length > 0) toast("error", `Not a readable PDF: ${skipped.join(", ")}`);
  };

  const move = (index: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const moveTo = (from: number, to: number) => {
    setFiles((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const totalPages = useMemo(() => files.reduce((n, f) => n + f.pages, 0), [files]);

  const merge = () =>
    run(async () => {
      if (files.length === 0) throw new Error("Add at least one PDF first");
      const out = await PDFDocument.create();
      for (const f of files) {
        const doc = await loadPdf(f.bytes);
        const pages = await out.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      const bytes = await out.save();
      return { name: `${name.trim() || "merged"}.pdf`, mime: "application/pdf", bytes };
    });

  return (
    <ToolPage
      title="Merge PDF"
      description="Combine several documents into one file, in the order you choose."
      action={result ? undefined : (
        <Button className="w-full" disabled={files.length === 0} loading={busy} onClick={merge}>
          Merge PDFs
        </Button>
      )}
    >
      {result ? (
        <ResultCard
          result={result}
          onReset={() => {
            reset();
            setFiles([]);
          }}
        />
      ) : (
        <>
          {files.length > 0 ? (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              {files.length} file{files.length > 1 ? "s" : ""} &middot; {totalPages} page{totalPages > 1 ? "s" : ""}
            </p>
          ) : null}
          {files.map((f, i) => (
            <div
              key={f.id}
              draggable
              onDragStart={(e) => {
                setDragIndex(i);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== i) moveTo(dragIndex, i);
                setDragIndex(null);
              }}
              className={dragIndex === i ? "opacity-50" : undefined}
            >
              <FileCard
                name={f.name}
                meta={`${formatBytes(f.size)} · ${f.pages} page${f.pages > 1 ? "s" : ""}`}
                actions={
                  <>
                    <IconButton label={`Move ${f.name} up`} onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Move ${f.name} down`} onClick={() => move(i, 1)} disabled={i === files.length - 1}>
                      <ArrowDown className="h-4 w-4" />
                    </IconButton>
                  </>
                }
                onRemove={() => setFiles(files.filter((x) => x.id !== f.id))}
              />
            </div>
          ))}
          <Dropzone
            accept="application/pdf"
            multiple
            icon={<Layers className="h-6 w-6" />}
            title="Select PDF files"
            hint="Tap to browse or drop them here"
            onFiles={add}
          />
          {files.length > 0 ? (
            <Field label="Output filename" htmlFor="merge-name">
              <Input id="merge-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="merged" />
            </Field>
          ) : null}
        </>
      )}
    </ToolPage>
  );
}
