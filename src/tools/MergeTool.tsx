import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Layers, RotateCw } from "lucide-react";
import { PDFDocument, degrees } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, IconButton, Input } from "../components/ui";
import { FileCard, ResultCard, ToolPage } from "./shared";
import { useToast } from "../components/Toast";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPage } from "../lib/pdf";
import { formatBytes, readFileAsArrayBuffer } from "../lib/utils";

type Item = { id: string; name: string; bytes: ArrayBuffer; pages: number; size: number; rotate: number; thumb?: string };

export default function MergeTool() {
  const [files, setFiles] = useState<Item[]>([]);
  const [name, setName] = useState("merged");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const toast = useToast();
  const { busy, result, run, reset } = useProcessor({ id: "merge", name: "Gabung PDF" });

  const add = async (list: File[]) => {
    const next: Item[] = [];
    const skipped: string[] = [];
    for (const f of list) {
      const bytes = await readFileAsArrayBuffer(f);
      try {
        const doc = await loadPdf(bytes);
        next.push({ id: crypto.randomUUID(), name: f.name, bytes, pages: doc.getPageCount(), size: f.size, rotate: 0 });
      } catch {
        skipped.push(f.name);
      }
    }
    setFiles((prev) => [...prev, ...next]);
    // Thumbnails fill in asynchronously; the file is usable right away.
    for (const item of next) {
      renderPage(item.bytes, 1, 0.35)
        .then((c) => {
          const thumb = c.toDataURL("image/png");
          setFiles((prev) => prev.map((f) => (f.id === item.id ? { ...f, thumb } : f)));
        })
        .catch(() => {
          /* a thumbnail is a nice-to-have; the file still merges without it */
        });
    }
    if (skipped.length > 0) toast("error", `Bukan PDF yang bisa dibaca: ${skipped.join(", ")}`);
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

  const rotate = (id: string) =>
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, rotate: (f.rotate + 90) % 360 } : f)));

  const totalPages = useMemo(() => files.reduce((n, f) => n + f.pages, 0), [files]);

  const merge = () =>
    run(async () => {
      if (files.length === 0) throw new Error("Tambahkan minimal satu PDF dulu");
      const out = await PDFDocument.create();
      for (const f of files) {
        const doc = await loadPdf(f.bytes);
        const pages = await out.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => {
          if (f.rotate) p.setRotation(degrees((p.getRotation().angle + f.rotate) % 360));
          out.addPage(p);
        });
      }
      const bytes = await out.save();
      return { name: `${name.trim() || "merged"}.pdf`, mime: "application/pdf", bytes };
    });

  return (
    <ToolPage
      title="Gabung PDF"
      description="Gabungkan beberapa dokumen jadi satu berkas, urutannya kamu tentukan. Putar berkas yang miring sebelum digabung."
      action={result ? undefined : (
        <Button className="w-full" disabled={files.length === 0} loading={busy} onClick={merge}>
          Gabung PDF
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
              {files.length} berkas &middot; {totalPages} halaman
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
                thumb={f.thumb}
                thumbStyle={
                  f.rotate
                    ? { transform: `rotate(${f.rotate}deg) scale(${f.rotate % 180 === 90 ? 0.68 : 1})` }
                    : undefined
                }
                meta={`${formatBytes(f.size)} · ${f.pages} halaman${f.rotate ? ` · diputar ${f.rotate}°` : ""}`}
                actions={
                  <>
                    <IconButton label={`Putar ${f.name} 90°`} onClick={() => rotate(f.id)}>
                      <RotateCw className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Pindahkan ${f.name} naik`} onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Pindahkan ${f.name} turun`} onClick={() => move(i, 1)} disabled={i === files.length - 1}>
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
            title="Pilih berkas PDF"
            hint="Ketuk untuk memilih atau lepas di sini"
            onFiles={add}
          />
          {files.length > 0 ? (
            <Field label="Nama berkas keluaran" htmlFor="merge-name">
              <Input id="merge-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="merged" />
            </Field>
          ) : null}
        </>
      )}
    </ToolPage>
  );
}
