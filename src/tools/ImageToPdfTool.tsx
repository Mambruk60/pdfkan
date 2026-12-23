import { useState } from "react";
import { Images } from "lucide-react";
import { PDFDocument, type PDFImage } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { FileCard, ResultCard, ToolPage } from "./shared";
import { useProcessor } from "./useProcessor";
import { formatBytes } from "../lib/utils";

type Item = { id: string; name: string; bytes: ArrayBuffer; type: string; size: number };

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
  const { busy, result, run, reset } = useProcessor({ id: "image-to-pdf", name: "Image to PDF" });

  const add = async (files: File[]) => {
    const next: Item[] = [];
    for (const f of files) {
      next.push({ id: crypto.randomUUID(), name: f.name, bytes: await f.arrayBuffer(), type: f.type, size: f.size });
    }
    setItems((prev) => [...prev, ...next]);
  };

  const generate = () =>
    run(async () => {
      if (items.length === 0) throw new Error("Add at least one image first");
      const doc = await PDFDocument.create();
      for (const item of items) {
        const img = await embed(doc, item);
        const page = doc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      return {
        name: `${name.trim() || "images"}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Image to PDF"
      description="Turn photos and screenshots into one tidy document."
      action={result ? undefined : (
        <Button className="w-full" disabled={items.length === 0} loading={busy} onClick={generate}>
          Generate PDF
        </Button>
      )}
    >
      {result ? (
        <ResultCard
          result={result}
          onReset={() => {
            reset();
            setItems([]);
          }}
        />
      ) : (
        <>
          {items.length > 0 ? (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{items.length} images</p>
          ) : null}
          {items.map((it) => (
            <FileCard
              key={it.id}
              name={it.name}
              meta={formatBytes(it.size)}
              onRemove={() => setItems(items.filter((x) => x.id !== it.id))}
            />
          ))}
          <Dropzone
            accept="image/jpeg,image/png,image/webp"
            multiple
            icon={<Images className="h-6 w-6" />}
            title="Select images"
            hint="JPG, PNG or WebP"
            onFiles={add}
          />
          {items.length > 0 ? (
            <Field label="Filename" htmlFor="i2p-name">
              <Input id="i2p-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          ) : null}
        </>
      )}
    </ToolPage>
  );
}
