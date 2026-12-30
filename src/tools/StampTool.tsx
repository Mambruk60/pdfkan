import { useEffect, useState } from "react";
import { ImagePlus, Stamp } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/Toast";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { MM_TO_PT, loadPdf } from "../lib/pdf";
import { baseName, formatBytes } from "../lib/utils";

type Position = "top-left" | "top-right" | "bottom-left" | "bottom-right" | "center";
type PagesMode = "all" | "first" | "last";
type StampImage = {
  name: string;
  bytes: ArrayBuffer;
  type: "image/png" | "image/jpeg";
  width: number;
  height: number;
  thumb: string;
  size: number;
};

async function readStampImage(file: File): Promise<StampImage> {
  const bytes = await file.arrayBuffer();
  const blob = new Blob([bytes], { type: file.type || "image/png" });
  const bitmap = await createImageBitmap(blob);
  const thumbScale = Math.min(1, 160 / Math.max(bitmap.width, bitmap.height));
  const thumbCanvas = document.createElement("canvas");
  thumbCanvas.width = Math.max(1, Math.round(bitmap.width * thumbScale));
  thumbCanvas.height = Math.max(1, Math.round(bitmap.height * thumbScale));
  const tctx = thumbCanvas.getContext("2d")!;
  tctx.fillStyle = "#ffffff";
  tctx.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
  tctx.drawImage(bitmap, 0, 0, thumbCanvas.width, thumbCanvas.height);
  const thumb = thumbCanvas.toDataURL("image/jpeg", 0.7);

  if (file.type === "image/png" || file.type === "image/jpeg") {
    return {
      name: file.name,
      bytes,
      type: file.type,
      width: bitmap.width,
      height: bitmap.height,
      thumb,
      size: file.size,
    };
  }

  // WebP and anything else: rasterize through a canvas first.
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0);
  const jpeg = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/jpeg", 0.92));
  return {
    name: file.name,
    bytes: await jpeg.arrayBuffer(),
    type: "image/jpeg",
    width: bitmap.width,
    height: bitmap.height,
    thumb,
    size: file.size,
  };
}

function mmValue(s: string): number {
  const v = parseFloat(s.replace(",", "."));
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}

export default function StampTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [image, setImage] = useState<StampImage | null>(null);
  const [position, setPosition] = useState<Position>("bottom-right");
  const [pagesMode, setPagesMode] = useState<PagesMode>("all");
  const [widthPct, setWidthPct] = useState(20);
  const [opacity, setOpacity] = useState(100);
  const [margin, setMargin] = useState("8");
  const [name, setName] = useState("stamped");
  const toast = useToast();
  const { busy, result, run, reset } = useProcessor({ id: "stamp-pdf", name: "Stempel Gambar" });

  useEffect(() => {
    if (file) setName(`${baseName(file.name)}-stamped`);
  }, [file]);

  const pickImage = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    try {
      setImage(await readStampImage(f));
      reset();
    } catch {
      toast("error", `Gambar tidak bisa dibaca: ${f.name}`);
    }
  };

  const resetPdf = () => {
    resetFile();
    reset();
    setImage(null);
  };

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (!image) throw new Error("Pilih gambar stempel dulu");
      const doc = await loadPdf(file.bytes);
      const img =
        image.type === "image/png"
          ? await doc.embedPng(new Uint8Array(image.bytes))
          : await doc.embedJpg(new Uint8Array(image.bytes));
      const marginPt = mmValue(margin) * MM_TO_PT;
      const pages = doc.getPages();
      const targets =
        pagesMode === "first" ? [pages[0]] : pagesMode === "last" ? [pages[pages.length - 1]] : pages;
      for (const page of targets) {
        const { width, height } = page.getSize();
        let w = (widthPct / 100) * width;
        let h = w * (img.height / img.width);
        const maxH = height - marginPt * 2;
        if (maxH <= 10 || width - marginPt * 2 <= 10) {
          throw new Error("Margin terlalu besar untuk ukuran halaman ini");
        }
        if (h > maxH) {
          h = maxH;
          w = h * (img.width / img.height);
        }
        let x = marginPt;
        let y = height - marginPt - h;
        if (position === "top-right" || position === "bottom-right") x = width - marginPt - w;
        if (position === "bottom-left" || position === "bottom-right") y = marginPt;
        if (position === "center") {
          x = (width - w) / 2;
          y = (height - h) / 2;
        }
        page.drawImage(img, { x, y, width: w, height: h, opacity: opacity / 100 });
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-stamped`}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Stempel Gambar"
      description="Tempel logo, stempel, atau gambar ke halaman PDF dengan posisi dan ukuran yang kamu atur."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || !image} loading={busy} onClick={process}>
          Tempel stempel
        </Button>
      )}
    >
      {result ? (
        <ResultCard
          result={result}
          onReset={() => {
            reset();
            resetFile();
            setImage(null);
          }}
        />
      ) : file ? (
        <>
          <FileCard name={file.name} onRemove={resetPdf} />
          {image ? (
            <FileCard
              name={image.name}
              meta={`${image.width} × ${image.height} px · ${formatBytes(image.size)}`}
              thumb={image.thumb}
              onRemove={() => {
                setImage(null);
                reset();
              }}
            />
          ) : (
            <Dropzone
              accept="image/png,image/jpeg,image/webp"
              icon={<ImagePlus className="h-6 w-6" />}
              title="Pilih gambar stempel"
              hint="PNG, JPG atau WebP - PNG transparan didukung"
              onFiles={pickImage}
            />
          )}
          {image ? (
            <>
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="Posisi di halaman" htmlFor="stamp-pos">
                  <Select id="stamp-pos" value={position} onChange={(e) => setPosition(e.target.value as Position)}>
                    <option value="top-left">Kiri atas</option>
                    <option value="top-right">Kanan atas</option>
                    <option value="bottom-left">Kiri bawah</option>
                    <option value="bottom-right">Kanan bawah</option>
                    <option value="center">Tengah</option>
                  </Select>
                </Field>
                <Field label="Halaman tujuan" htmlFor="stamp-pages">
                  <Select id="stamp-pages" value={pagesMode} onChange={(e) => setPagesMode(e.target.value as PagesMode)}>
                    <option value="all">Semua halaman</option>
                    <option value="first">Halaman pertama</option>
                    <option value="last">Halaman terakhir</option>
                  </Select>
                </Field>
              </div>
              <Field label={`Ukuran - ${widthPct}% lebar halaman`} htmlFor="stamp-width">
                <input
                  id="stamp-width"
                  type="range"
                  min={5}
                  max={50}
                  step={1}
                  value={widthPct}
                  onChange={(e) => setWidthPct(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-2 accent-accent-strong"
                />
              </Field>
              <Field label={`Opasitas - ${opacity}%`} htmlFor="stamp-opacity">
                <input
                  id="stamp-opacity"
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-2 accent-accent-strong"
                />
              </Field>
              <Field label="Margin (mm)" htmlFor="stamp-margin">
                <Input
                  id="stamp-margin"
                  type="number"
                  min={0}
                  step={1}
                  value={margin}
                  onChange={(e) => setMargin(e.target.value)}
                />
              </Field>
              <Field label="Nama berkas keluaran" htmlFor="stamp-name">
                <Input id="stamp-name" value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
            </>
          ) : (
            <Field label="Nama berkas keluaran" htmlFor="stamp-name">
              <Input id="stamp-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          )}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Stamp className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk memilih dokumen yang akan diberi stempel"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
