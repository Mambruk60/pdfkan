import { useState } from "react";
import { Type } from "lucide-react";
import { StandardFonts, degrees, rgb } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf } from "../lib/pdf";
import { baseName } from "../lib/utils";

export default function WatermarkTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [text, setText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(30);
  const [name, setName] = useState("watermarked");
  const { busy, result, run, reset } = useProcessor({ id: "watermark", name: "Tanda Air" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (!text.trim()) throw new Error("Tulis dulu teks tanda airnya");
      const doc = await loadPdf(file.bytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        const size = Math.max(24, Math.min(72, Math.min(width, height) / 8));
        const w = font.widthOfTextAtSize(text, size);
        page.drawText(text, {
          x: width / 2 - w / 2,
          y: height / 2 - size / 2,
          size,
          font,
          color: rgb(0.45, 0.45, 0.45),
          opacity: opacity / 100,
          rotate: degrees(45),
        });
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-watermarked`}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Tanda Air"
      description="Tempel teks diagonal di seluruh halaman."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Tambah tanda air
        </Button>
      )}
    >
      {file ? (
        <>
          <Field label="Teks tanda air" htmlFor="wm-text">
            <Input id="wm-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="CONFIDENTIAL" />
          </Field>
          <Field label={`Opasitas - ${opacity}%`} htmlFor="wm-opacity">
            <input
              id="wm-opacity"
              type="range"
              min={10}
              max={60}
              step={5}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-2 accent-accent-strong"
            />
          </Field>
          <Field label="Nama berkas keluaran" htmlFor="wm-name">
            <Input id="wm-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Type className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai memberi tanda air"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
