import { useState } from "react";
import { FileImage } from "lucide-react";
import { zipSync } from "fflate";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPages } from "../lib/pdf";
import { baseName, downloadBytes } from "../lib/utils";

type Dpi = "72" | "150" | "300";
type Fmt = "jpg" | "png";
type SaveAs = "zip" | "separate";

export default function PdfToImageTool() {
  const { file, onFiles } = useSingleFile();
  const [dpi, setDpi] = useState<Dpi>("150");
  const [fmt, setFmt] = useState<Fmt>("jpg");
  const [saveAs, setSaveAs] = useState<SaveAs>("zip");
  const [name, setName] = useState("images");
  const { busy, result, run, reset } = useProcessor({ id: "pdf-to-image", name: "PDF to Image" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      const doc = await loadPdf(file.bytes);
      const count = doc.getPageCount();
      const scale = Number(dpi) / 72;
      const canvases = await renderPages(
        file.bytes,
        Array.from({ length: count }, (_, i) => i + 1),
        scale
      );
      const mime = fmt === "png" ? "image/png" : "image/jpeg";
      const images: Record<string, Uint8Array> = {};
      const outBase = name.trim() || `${baseName(file.name)}-images`;
      for (let i = 0; i < canvases.length; i++) {
        const blob = await new Promise<Blob>((res) =>
          canvases[i].toBlob((b) => res(b!), mime, fmt === "jpg" ? 0.9 : undefined)
        );
        images[`${outBase}-${String(i + 1).padStart(3, "0")}.${fmt}`] = new Uint8Array(await blob.arrayBuffer());
      }
      if (saveAs === "zip") {
        return { name: `${outBase}.zip`, mime: "application/zip", bytes: zipSync(images) };
      }
      const entries = Object.entries(images);
      entries.forEach(([n, b]) => downloadBytes(b, n, mime));
      const [firstName, firstBytes] = entries[0];
      return { name: firstName, mime, bytes: firstBytes };
    });

  return (
    <ToolPage
      title="PDF to Image"
      description="Export every page as a picture. Pick the quality and where it goes."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Convert to images
        </Button>
      )}
    >
      {file ? (
        <>
          <Segmented<Dpi>
            label="Quality (DPI)"
            value={dpi}
            onChange={setDpi}
            options={[
              { value: "72", label: "72", sub: "Draft" },
              { value: "150", label: "150", sub: "Standard" },
              { value: "300", label: "300", sub: "Print" },
            ]}
          />
          <Segmented<Fmt>
            label="Image format"
            value={fmt}
            onChange={setFmt}
            options={[
              { value: "jpg", label: "JPG" },
              { value: "png", label: "PNG" },
            ]}
          />
          <Segmented<SaveAs>
            label="Save as"
            value={saveAs}
            onChange={setSaveAs}
            options={[
              { value: "zip", label: "Single ZIP" },
              { value: "separate", label: "Separate files" },
            ]}
          />
          <Field label="Output name" htmlFor="p2i-name">
            <Input id="p2i-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => reset()} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<FileImage className="h-6 w-6" />}
          title="Select PDF"
          hint="Tap to start converting"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
