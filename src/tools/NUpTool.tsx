import { useEffect, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { PDFDocument, rgb } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Select, Switch } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { MM_TO_PT, drawEmbeddedUpright, loadPdf, tryEmbedPageUpright, type UprightEmbed } from "../lib/pdf";
import { baseName } from "../lib/utils";

type SheetSize = "A4" | "Letter" | "A3";
type Orientation = "portrait" | "landscape";
type PerSheet = "2" | "4" | "6" | "9";

const SHEETS: Record<SheetSize, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  A3: [841.89, 1190.55],
};

function gridFor(perSheet: number, orientation: Orientation): { cols: number; rows: number } {
  if (perSheet === 2) return orientation === "portrait" ? { cols: 1, rows: 2 } : { cols: 2, rows: 1 };
  if (perSheet === 6) return orientation === "portrait" ? { cols: 2, rows: 3 } : { cols: 3, rows: 2 };
  if (perSheet === 9) return { cols: 3, rows: 3 };
  return { cols: 2, rows: 2 };
}

function mmValue(s: string): number {
  const v = parseFloat(s.replace(",", "."));
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}

export default function NUpTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [pageCount, setPageCount] = useState(0);
  const [perSheet, setPerSheet] = useState<PerSheet>("2");
  const [sheetSize, setSheetSize] = useState<SheetSize>("A4");
  const [orientation, setOrientation] = useState<Orientation>("portrait");
  const [margin, setMargin] = useState("6");
  const [gap, setGap] = useState("4");
  const [border, setBorder] = useState(false);
  const [name, setName] = useState("n-up");
  const { busy, result, run, reset } = useProcessor({ id: "n-up", name: "N-Up" });

  useEffect(() => {
    let alive = true;
    if (!file) {
      setPageCount(0);
      return;
    }
    setName(`${baseName(file.name)}-nup`);
    loadPdf(file.bytes)
      .then((doc) => {
        if (alive) setPageCount(doc.getPageCount());
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [file]);

  const per = parseInt(perSheet, 10);
  const sheets = pageCount > 0 ? Math.ceil(pageCount / per) : 0;
  const grid = gridFor(per, orientation);

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const marginPt = mmValue(margin) * MM_TO_PT;
      const gapPt = mmValue(gap) * MM_TO_PT;
      const base = SHEETS[sheetSize];
      const sw = orientation === "landscape" ? base[1] : base[0];
      const sh = orientation === "landscape" ? base[0] : base[1];
      const usableW = sw - marginPt * 2;
      const usableH = sh - marginPt * 2;
      const cellW = (usableW - gapPt * (grid.cols - 1)) / grid.cols;
      const cellH = (usableH - gapPt * (grid.rows - 1)) / grid.rows;
      if (cellW < 20 || cellH < 20) {
        throw new Error("Margin atau jarak terlalu besar untuk ukuran lembar yang dipilih");
      }

      const src = await loadPdf(file.bytes);
      const pages = src.getPages();
      const out = await PDFDocument.create();
      const embedded: Array<UprightEmbed | null> = [];
      for (const page of pages) embedded.push(await tryEmbedPageUpright(out, page));

      for (let s = 0; s < sheets; s++) {
        const sheet = out.addPage([sw, sh]);
        for (let k = 0; k < per; k++) {
          const idx = s * per + k;
          if (idx >= pages.length) break;
          const r = Math.floor(k / grid.cols);
          const c = k % grid.cols;
          const x = marginPt + c * (cellW + gapPt);
          const y = sh - marginPt - r * (cellH + gapPt) - cellH;
          if (border) {
            sheet.drawRectangle({
              x,
              y,
              width: cellW,
              height: cellH,
              borderColor: rgb(0.78, 0.78, 0.78),
              borderWidth: 0.5,
            });
          }
          const item = embedded[idx];
          if (!item) continue;
          const scale = Math.min(cellW / item.width, cellH / item.height);
          const drawW = item.width * scale;
          const drawH = item.height * scale;
          drawEmbeddedUpright(sheet, item, {
            x: x + (cellW - drawW) / 2,
            y: y + (cellH - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }

      return {
        name: `${name.trim() || `${baseName(file.name)}-nup`}.pdf`,
        mime: "application/pdf",
        bytes: await out.save(),
      };
    });

  return (
    <ToolPage
      title="N-Up (Banyak per Lembar)"
      description="Cetak beberapa halaman PDF dalam satu lembar agar hemat kertas."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Buat N-up
        </Button>
      )}
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
            meta={
              pageCount > 0
                ? `${pageCount} halaman → ${sheets} lembar (${per} per lembar)`
                : undefined
            }
            onRemove={() => {
              resetFile();
              reset();
            }}
          />
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label="Halaman per lembar" htmlFor="nup-per">
              <Select id="nup-per" value={perSheet} onChange={(e) => setPerSheet(e.target.value as PerSheet)}>
                <option value="2">2 halaman</option>
                <option value="4">4 halaman</option>
                <option value="6">6 halaman</option>
                <option value="9">9 halaman</option>
              </Select>
            </Field>
            <Field label="Ukuran lembar" htmlFor="nup-size">
              <Select id="nup-size" value={sheetSize} onChange={(e) => setSheetSize(e.target.value as SheetSize)}>
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
                <option value="A3">A3</option>
              </Select>
            </Field>
            <Field label="Orientasi lembar" htmlFor="nup-orientation">
              <Select
                id="nup-orientation"
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as Orientation)}
              >
                <option value="portrait">Potret</option>
                <option value="landscape">Lanskap</option>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-x-4">
              <Field label="Margin (mm)" htmlFor="nup-margin">
                <Input id="nup-margin" type="number" min={0} step={1} value={margin} onChange={(e) => setMargin(e.target.value)} />
              </Field>
              <Field label="Jarak (mm)" htmlFor="nup-gap">
                <Input id="nup-gap" type="number" min={0} step={1} value={gap} onChange={(e) => setGap(e.target.value)} />
              </Field>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={border} onChange={setBorder} label="Gambar garis batas tiap halaman" />
            <span className="text-sm">Gambar garis batas tiap halaman</span>
          </div>
          <p className="text-xs text-muted">
            Halaman disusun kiri ke kanan lalu atas ke bawah. Halaman terakhir yang tidak penuh dibiarkan kosong.
          </p>
          <Field label="Nama berkas keluaran" htmlFor="nup-name">
            <Input id="nup-name" value={name} onChange={(e) => setName(e.target.value)} />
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
          icon={<LayoutGrid className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai menyusun beberapa halaman per lembar"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
