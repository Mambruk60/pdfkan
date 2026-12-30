import { useEffect, useState } from "react";
import { Scaling } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented, Select } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { MM_TO_PT, drawEmbeddedUpright, loadPdf, pageDisplaySize, tryEmbedPageUpright } from "../lib/pdf";
import { baseName } from "../lib/utils";

type SizeKey = "A4" | "Letter" | "Legal" | "A3" | "A5";
type Orientation = "auto" | "portrait" | "landscape";
type FitMode = "fit" | "stretch";

/** Portrait dimensions in PDF points. */
const SIZES: Record<SizeKey, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  Legal: [612, 1008],
  A3: [841.89, 1190.55],
  A5: [419.53, 595.28],
};

function mmValue(s: string): number {
  const v = parseFloat(s.replace(",", "."));
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}

export default function ResizeTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [pageCount, setPageCount] = useState(0);
  const [sizeKey, setSizeKey] = useState<SizeKey>("A4");
  const [orientation, setOrientation] = useState<Orientation>("auto");
  const [fitMode, setFitMode] = useState<FitMode>("fit");
  const [margin, setMargin] = useState("0");
  const [name, setName] = useState("resized");
  const { busy, result, run, reset } = useProcessor({ id: "resize-pdf", name: "Ubah Ukuran PDF" });

  useEffect(() => {
    let alive = true;
    if (!file) {
      setPageCount(0);
      return;
    }
    setName(`${baseName(file.name)}-resized`);
    loadPdf(file.bytes)
      .then((doc) => {
        if (alive) setPageCount(doc.getPageCount());
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [file]);

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const marginPt = mmValue(margin) * MM_TO_PT;
      const [shortSide, longSide] = SIZES[sizeKey];
      const src = await loadPdf(file.bytes);
      const out = await PDFDocument.create();
      for (const page of src.getPages()) {
        const display = pageDisplaySize(page);
        let tw = shortSide;
        let th = longSide;
        if (orientation === "landscape" || (orientation === "auto" && display.width > display.height)) {
          tw = longSide;
          th = shortSide;
        }
        const areaW = tw - marginPt * 2;
        const areaH = th - marginPt * 2;
        if (areaW < 20 || areaH < 20) {
          throw new Error("Margin terlalu besar untuk ukuran halaman yang dipilih");
        }
        const target = out.addPage([tw, th]);
        const embed = await tryEmbedPageUpright(out, page);
        if (!embed) continue;
        let drawW: number;
        let drawH: number;
        if (fitMode === "stretch") {
          drawW = areaW;
          drawH = areaH;
        } else {
          const scale = Math.min(areaW / embed.width, areaH / embed.height);
          drawW = embed.width * scale;
          drawH = embed.height * scale;
        }
        drawEmbeddedUpright(target, embed, {
          x: marginPt + (areaW - drawW) / 2,
          y: marginPt + (areaH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-resized`}.pdf`,
        mime: "application/pdf",
        bytes: await out.save(),
      };
    });

  return (
    <ToolPage
      title="Ubah Ukuran PDF"
      description="Skalakan setiap halaman ke ukuran kertas standar tanpa kehilangan kualitas teks."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Ubah ukuran PDF
        </Button>
      )}
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
            meta={pageCount > 0 ? `${pageCount} halaman` : undefined}
            onRemove={() => {
              resetFile();
              reset();
            }}
          />
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label="Ukuran tujuan" htmlFor="resize-size">
              <Select id="resize-size" value={sizeKey} onChange={(e) => setSizeKey(e.target.value as SizeKey)}>
                <option value="A4">A4 (210 × 297 mm)</option>
                <option value="Letter">Letter (8.5 × 11 in)</option>
                <option value="Legal">Legal (8.5 × 14 in)</option>
                <option value="A3">A3 (297 × 420 mm)</option>
                <option value="A5">A5 (148 × 210 mm)</option>
              </Select>
            </Field>
            <Field label="Orientasi" htmlFor="resize-orientation">
              <Select
                id="resize-orientation"
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as Orientation)}
              >
                <option value="auto">Otomatis (ikuti halaman)</option>
                <option value="portrait">Potret</option>
                <option value="landscape">Lanskap</option>
              </Select>
            </Field>
          </div>
          <Segmented<FitMode>
            label="Cara menyesuaikan"
            value={fitMode}
            onChange={setFitMode}
            options={[
              { value: "fit", label: "Paskan", sub: "Rasio tetap, tanpa terpotong" },
              { value: "stretch", label: "Rentangkan", sub: "Isi penuh halaman" },
            ]}
          />
          <Field label="Margin (mm)" htmlFor="resize-margin" hint="Ruang kosong di sekeliling konten.">
            <Input
              id="resize-margin"
              type="number"
              min={0}
              step={1}
              value={margin}
              onChange={(e) => setMargin(e.target.value)}
            />
          </Field>
          <Field label="Nama berkas keluaran" htmlFor="resize-name">
            <Input id="resize-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Scaling className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai mengubah ukuran"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
