import { useState } from "react";
import { ArrowDown, ArrowUp, FilePlus2 } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, IconButton, Input } from "../components/ui";
import { useToast } from "../components/Toast";
import { FileCard, ResultCard, ToolPage } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, pageDisplaySize } from "../lib/pdf";
import { baseName, formatBytes, readFileAsArrayBuffer } from "../lib/utils";

type MainFile = { name: string; bytes: ArrayBuffer; pages: number };
type Extra = { id: string; name: string; bytes: ArrayBuffer; pages: number; size: number };

export default function InsertPdfTool() {
  const [main, setMain] = useState<MainFile | null>(null);
  const [extras, setExtras] = useState<Extra[]>([]);
  const [after, setAfter] = useState("1");
  const [blank, setBlank] = useState("0");
  const [name, setName] = useState("inserted");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const toast = useToast();
  const { busy, result, run, reset } = useProcessor({ id: "insert-pdf", name: "Sisipkan PDF" });

  const addMain = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const bytes = await readFileAsArrayBuffer(f);
    try {
      const doc = await loadPdf(bytes);
      const pages = doc.getPageCount();
      setMain({ name: f.name, bytes, pages });
      setAfter(String(pages));
      setBlank("0");
      setExtras([]);
      setName(`${baseName(f.name)}-inserted`);
      reset();
    } catch {
      toast("error", `Bukan PDF yang bisa dibaca: ${f.name}`);
    }
  };

  const addExtras = async (list: File[]) => {
    const next: Extra[] = [];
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
    setExtras((prev) => [...prev, ...next]);
    if (skipped.length > 0) toast("error", `Bukan PDF yang bisa dibaca: ${skipped.join(", ")}`);
  };

  const move = (index: number, dir: -1 | 1) => {
    setExtras((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const moveTo = (from: number, to: number) => {
    setExtras((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const resetAll = () => {
    reset();
    setMain(null);
    setExtras([]);
    setAfter("1");
    setBlank("0");
    setName("inserted");
  };

  const blankCount = Math.max(0, Math.min(50, parseInt(blank, 10) || 0));
  const extraPages = extras.reduce((n, f) => n + f.pages, 0);
  const totalPages = (main?.pages ?? 0) + extraPages + blankCount;
  const hasInsert = extras.length > 0 || blankCount > 0;

  const insert = () =>
    run(async () => {
      if (!main) throw new Error("Pilih PDF utama dulu");
      if (!hasInsert) throw new Error("Tambahkan PDF lain atau minimal satu halaman kosong");
      const pos = Math.max(0, Math.min(main.pages, parseInt(after, 10) || 0));
      const src = await loadPdf(main.bytes);
      const out = await PDFDocument.create();

      const left = await out.copyPages(src, Array.from({ length: pos }, (_, i) => i));
      left.forEach((p) => out.addPage(p));

      for (const ex of extras) {
        const exDoc = await loadPdf(ex.bytes);
        const copied = await out.copyPages(exDoc, exDoc.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      }

      if (blankCount > 0) {
        const ref = src.getPage(pos > 0 ? pos - 1 : 0);
        const size = pageDisplaySize(ref);
        for (let i = 0; i < blankCount; i++) out.addPage([size.width, size.height]);
      }

      const right = await out.copyPages(
        src,
        Array.from({ length: main.pages - pos }, (_, i) => pos + i)
      );
      right.forEach((p) => out.addPage(p));

      return {
        name: `${name.trim() || `${baseName(main.name)}-inserted`}.pdf`,
        mime: "application/pdf",
        bytes: await out.save(),
      };
    });

  return (
    <ToolPage
      title="Sisipkan PDF"
      description="Sisipkan PDF lain atau halaman kosong di posisi mana pun tanpa menggabungkan seluruh berkas."
      action={result ? undefined : (
        <Button className="w-full" disabled={!main || !hasInsert} loading={busy} onClick={insert}>
          Sisipkan halaman
        </Button>
      )}
    >
      {result ? (
        <ResultCard result={result} onReset={resetAll} />
      ) : main ? (
        <>
          <FileCard
            name={main.name}
            meta={`${main.pages} halaman · PDF utama`}
            onRemove={() => {
              resetAll();
            }}
          />
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field
              label="Sisipkan setelah halaman"
              htmlFor="insert-after"
              hint={`0 = di awal, ${main.pages} = di akhir`}
            >
              <Input
                id="insert-after"
                type="number"
                min={0}
                max={main.pages}
                value={after}
                onChange={(e) => {
                  setAfter(e.target.value);
                  reset();
                }}
              />
            </Field>
            <Field
              label="Halaman kosong"
              htmlFor="insert-blank"
              hint="Ditaruh setelah PDF tambahan"
            >
              <Input
                id="insert-blank"
                type="number"
                min={0}
                max={50}
                value={blank}
                onChange={(e) => {
                  setBlank(e.target.value);
                  reset();
                }}
              />
            </Field>
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            PDF tambahan · {extras.length} berkas · {extras.reduce((n, f) => n + f.pages, 0)} halaman
          </p>
          {extras.map((f, i) => (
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
                meta={`${formatBytes(f.size)} · ${f.pages} halaman`}
                actions={
                  <>
                    <IconButton label={`Pindahkan ${f.name} naik`} onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp className="h-4 w-4" />
                    </IconButton>
                    <IconButton
                      label={`Pindahkan ${f.name} turun`}
                      onClick={() => move(i, 1)}
                      disabled={i === extras.length - 1}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </IconButton>
                  </>
                }
                onRemove={() => {
                  setExtras(extras.filter((x) => x.id !== f.id));
                  reset();
                }}
              />
            </div>
          ))}
          <Dropzone
            accept="application/pdf"
            multiple
            icon={<FilePlus2 className="h-6 w-6" />}
            title="Tambah PDF lain (opsional)"
            hint="Ketuk untuk memilih berkas yang akan disisipkan"
            onFiles={addExtras}
          />
          {hasInsert ? (
            <p className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
              Hasil: {main.pages} halaman utama + {extraPages} halaman PDF tambahan + {blankCount} halaman kosong ={" "}
              <strong className="text-text">{totalPages} halaman</strong>.
            </p>
          ) : null}
          <Field label="Nama berkas keluaran" htmlFor="insert-name">
            <Input id="insert-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<FilePlus2 className="h-6 w-6" />}
          title="Pilih PDF utama"
          hint="Ketuk untuk memilih dokumen yang akan disisipi"
          onFiles={addMain}
        />
      )}
    </ToolPage>
  );
}
