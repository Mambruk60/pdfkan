import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Images } from "lucide-react";
import { PDFDocument, type PDFImage } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, IconButton, Input, Segmented } from "../components/ui";
import { FileCard, ResultCard, ToolPage } from "./shared";
import { useProcessor } from "./useProcessor";
import { MM_TO_PT } from "../lib/pdf";
import { formatBytes } from "../lib/utils";

type Item = { id: string; name: string; bytes: ArrayBuffer; type: string; size: number; url: string };
type PageSize = "auto" | "a4" | "letter";
type Margin = "0" | "10" | "20";

const PAGE_SIZES: Record<Exclude<PageSize, "auto">, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

async function embed(doc: PDFDocument, item: Item): Promise<PDFImage> {
  if (item.type === "image/png") return doc.embedPng(item.bytes);
  if (item.type === "image/jpeg") return doc.embedJpg(item.bytes);
  // webp and anything else: rasterize through a canvas first
  const bitmap = await createImageBitmap(new Blob([item.bytes], { type: item.type }));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  const jpeg = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/jpeg", 0.9));
  return doc.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
}

export default function ImageToPdfTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [name, setName] = useState("images-to-pdf");
  const [size, setSize] = useState<PageSize>("auto");
  const [margin, setMargin] = useState<Margin>("0");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const urlsRef = useRef<Set<string>>(new Set());
  const { busy, result, run, reset } = useProcessor({ id: "image-to-pdf", name: "Gambar ke PDF" });

  useEffect(
    () => () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current.clear();
    },
    []
  );

  const add = async (files: File[]) => {
    const next: Item[] = [];
    for (const f of files) {
      const url = URL.createObjectURL(f);
      urlsRef.current.add(url);
      next.push({ id: crypto.randomUUID(), name: f.name, bytes: await f.arrayBuffer(), type: f.type, size: f.size, url });
    }
    setItems((prev) => [...prev, ...next]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const gone = prev.find((x) => x.id === id);
      if (gone) {
        URL.revokeObjectURL(gone.url);
        urlsRef.current.delete(gone.url);
      }
      return prev.filter((x) => x.id !== id);
    });
  };

  const move = (index: number, dir: -1 | 1) => {
    setItems((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const moveTo = (from: number, to: number) => {
    setItems((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const clearAll = () => {
    items.forEach((it) => URL.revokeObjectURL(it.url));
    urlsRef.current.clear();
    setItems([]);
  };

  const generate = () =>
    run(async () => {
      if (items.length === 0) throw new Error("Tambahkan minimal satu gambar dulu");
      const marginPt = Number(margin) * MM_TO_PT;
      const doc = await PDFDocument.create();
      for (const item of items) {
        const img = await embed(doc, item);
        if (size === "auto") {
          const page = doc.addPage([img.width + marginPt * 2, img.height + marginPt * 2]);
          page.drawImage(img, { x: marginPt, y: marginPt, width: img.width, height: img.height });
        } else {
          const [pw0, ph0] = PAGE_SIZES[size];
          const landscape = img.width > img.height;
          const pw = landscape ? ph0 : pw0;
          const ph = landscape ? pw0 : ph0;
          const availW = pw - marginPt * 2;
          const availH = ph - marginPt * 2;
          if (availW <= 0 || availH <= 0) throw new Error("Margin terlalu besar untuk ukuran halaman ini");
          const page = doc.addPage([pw, ph]);
          const scale = Math.min(availW / img.width, availH / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
        }
      }
      return {
        name: `${name.trim() || "images"}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Gambar ke PDF"
      description="Jadikan foto dan tangkapan layar satu dokumen rapi. Atur ukuran halaman, margin, dan urutannya."
      action={result ? undefined : (
        <Button className="w-full" disabled={items.length === 0} loading={busy} onClick={generate}>
          Buat PDF
        </Button>
      )}
    >
      {result ? (
        <ResultCard result={result} onReset={() => { reset(); clearAll(); }} />
      ) : (
        <>
          {items.length > 0 ? (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{items.length} gambar</p>
          ) : null}
          {items.map((it, i) => (
            <div
              key={it.id}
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
                name={it.name}
                thumb={it.url}
                meta={formatBytes(it.size)}
                actions={
                  <>
                    <IconButton label={`Pindahkan ${it.name} naik`} onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Pindahkan ${it.name} turun`} onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                      <ArrowDown className="h-4 w-4" />
                    </IconButton>
                  </>
                }
                onRemove={() => removeItem(it.id)}
              />
            </div>
          ))}
          <Dropzone
            accept="image/jpeg,image/png,image/webp"
            multiple
            icon={<Images className="h-6 w-6" />}
            title="Pilih gambar"
            hint="JPG, PNG atau WebP. Seret kartu untuk mengubah urutan."
            onFiles={add}
          />
          {items.length > 0 ? (
            <>
              <Segmented<PageSize>
                label="Ukuran halaman"
                value={size}
                onChange={setSize}
                options={[
                  { value: "auto", label: "Ikut gambar", sub: "Ukuran asli" },
                  { value: "a4", label: "A4", sub: "210 × 297 mm" },
                  { value: "letter", label: "Letter", sub: "216 × 279 mm" },
                ]}
              />
              <Segmented<Margin>
                label="Margin halaman"
                value={margin}
                onChange={setMargin}
                options={[
                  { value: "0", label: "0 mm", sub: "Tanpa margin" },
                  { value: "10", label: "10 mm", sub: "Rapat" },
                  { value: "20", label: "20 mm", sub: "Lega" },
                ]}
              />
              <Field label="Nama berkas" htmlFor="i2p-name">
                <Input id="i2p-name" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
            </>
          ) : null}
        </>
      )}
    </ToolPage>
  );
}
