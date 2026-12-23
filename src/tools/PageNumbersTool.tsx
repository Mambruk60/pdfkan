import { useState } from "react";
import { Hash } from "lucide-react";
import { StandardFonts, rgb } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented, Select } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf } from "../lib/pdf";
import { baseName } from "../lib/utils";

type Position = "bottom" | "top";
type Format = "plain" | "slash" | "of";

export default function PageNumbersTool() {
  const { file, onFiles } = useSingleFile();
  const [position, setPosition] = useState<Position>("bottom");
  const [format, setFormat] = useState<Format>("slash");
  const [start, setStart] = useState("1");
  const [name, setName] = useState("numbered");
  const { busy, result, run, reset } = useProcessor({ id: "page-numbers", name: "Page Numbers" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      const doc = await loadPdf(file.bytes);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const base = Math.max(1, parseInt(start, 10) || 1);
      const pages = doc.getPages();
      pages.forEach((page, i) => {
        const n = base + i;
        const text = format === "plain" ? `${n}` : format === "slash" ? `${n} / ${pages.length}` : `Page ${n} of ${pages.length}`;
        const size = 10;
        const { width, height } = page.getSize();
        const w = font.widthOfTextAtSize(text, size);
        page.drawText(text, {
          x: (width - w) / 2,
          y: position === "bottom" ? 24 : height - 24 - size,
          size,
          font,
          color: rgb(0.25, 0.25, 0.25),
        });
      });
      return {
        name: `${name.trim() || `${baseName(file.name)}-numbered`}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Page Numbers"
      description="Stamp clean, centered numbers on every page."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Add page numbers
        </Button>
      )}
    >
      {file ? (
        <>
          <Segmented<Position>
            label="Position"
            value={position}
            onChange={setPosition}
            options={[
              { value: "bottom", label: "Bottom" },
              { value: "top", label: "Top" },
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Format" htmlFor="pn-format">
              <Select id="pn-format" value={format} onChange={(e) => setFormat(e.target.value as Format)}>
                <option value="plain">1</option>
                <option value="slash">1 / N</option>
                <option value="of">Page 1 of N</option>
              </Select>
            </Field>
            <Field label="Start at" htmlFor="pn-start">
              <Input id="pn-start" type="number" min={1} value={start} onChange={(e) => setStart(e.target.value)} />
            </Field>
          </div>
          <Field label="Output filename" htmlFor="pn-name">
            <Input id="pn-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => reset()} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Hash className="h-6 w-6" />}
          title="Select PDF"
          hint="Tap to start numbering"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
