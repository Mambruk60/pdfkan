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
  const { file, onFiles } = useSingleFile();
  const [text, setText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(30);
  const [name, setName] = useState("watermarked");
  const { busy, result, run, reset } = useProcessor({ id: "watermark", name: "Watermark" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      if (!text.trim()) throw new Error("Type the watermark text first");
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
      title="Watermark"
      description="Lay a diagonal text stamp over every page."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Add watermark
        </Button>
      )}
    >
      {file ? (
        <>
          <Field label="Watermark text" htmlFor="wm-text">
            <Input id="wm-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="CONFIDENTIAL" />
          </Field>
          <Field label={`Opacity - ${opacity}%`} htmlFor="wm-opacity">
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
          <Field label="Output filename" htmlFor="wm-name">
            <Input id="wm-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => reset()} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Type className="h-6 w-6" />}
          title="Select PDF"
          hint="Tap to start watermarking"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
