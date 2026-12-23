import { useState } from "react";
import { Contrast } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPages } from "../lib/pdf";
import { baseName } from "../lib/utils";

export default function GrayscaleTool() {
  const { file, onFiles } = useSingleFile();
  const [name, setName] = useState("grayscale");
  const { busy, result, run, reset } = useProcessor({ id: "grayscale", name: "Grayscale" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      const src = await loadPdf(file.bytes);
      const count = src.getPageCount();
      const canvases = await renderPages(
        file.bytes,
        Array.from({ length: count }, (_, i) => i + 1),
        1.5
      );
      const out = await PDFDocument.create();
      for (let i = 0; i < canvases.length; i++) {
        const c = canvases[i];
        const gray = document.createElement("canvas");
        gray.width = c.width;
        gray.height = c.height;
        const ctx = gray.getContext("2d")!;
        ctx.filter = "grayscale(1)";
        ctx.drawImage(c, 0, 0);
        const blob = await new Promise<Blob>((res) => gray.toBlob((b) => res(b!), "image/jpeg", 0.85));
        const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
        const { width, height } = src.getPage(i).getSize();
        const page = out.addPage([width, height]);
        page.drawImage(img, { x: 0, y: 0, width, height });
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-grayscale`}.pdf`,
        mime: "application/pdf",
        bytes: await out.save(),
      };
    });

  return (
    <ToolPage
      title="Grayscale"
      description="Turn every page black and white to save ink. Pages become images, so text stops being selectable."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Convert to grayscale
        </Button>
      )}
    >
      {file ? (
        <>
          <Field label="Output filename" htmlFor="gray-name">
            <Input id="gray-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => reset()} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Contrast className="h-6 w-6" />}
          title="Select PDF"
          hint="Tap to start desaturating"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
