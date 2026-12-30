import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Select, Switch } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { MM_TO_PT, drawEmbeddedUpright, loadPdf, tryEmbedPageUpright, type UprightEmbed } from "../lib/pdf";
import { baseName } from "../lib/utils";

type SheetSize = "A4" | "Letter" | "A3";
type Order = "sequential" | "fronts";

/** Portrait dimensions in PDF points; sheets are printed landscape. */
const SHEETS: Record<SheetSize, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  A3: [841.89, 1190.55],
};

function mmValue(s: string): number {
  const v = parseFloat(s.replace(",", "."));
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}

export default function BookletTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [pageCount, setPageCount] = useState(0);
  const [sheetSize, setSheetSize] = useState<SheetSize>("A4");
  const [order, setOrder] = useState<Order>("sequential");
  const [addBlank, setAddBlank] = useState(true);
  const [margin, setMargin] = useState("6");
  const [gutter, setGutter] = useState("0");
  const [name, setName] = useState("booklet");
  const { busy, result, run, reset } = useProcessor({ id: "booklet", name: "Booklet PDF" });

  useEffect(() => {
    let alive = true;
    if (!file) {
      setPageCount(0);
      return;
    }
    setName(`${baseName(file.name)}-booklet`);
    loadPdf(file.bytes)
      .then((doc) => {
        if (alive) setPageCount(doc.getPageCount());
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [file]);

  const padded = pageCount > 0 ? Math.ceil(pageCount / 4) * 4 : 0;
  const sheets = padded / 4;
  const needsBlank = pageCount > 0 && pageCount % 4 !== 0;

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const src = await loadPdf(file.bytes);
      const pages = src.getPages();
      const total = pages.length;
      if (total % 4 !== 0 && !addBlank) {
        throw new Error("Jumlah halaman harus kelipatan 4. Aktifkan tambah halaman kosong atau pilih PDF lain.");
      }
      const slots = Math.ceil(total / 4) * 4;
      const sheetCount = slots / 4;
      const base = SHEETS[sheetSize];
      const sw = base[1];
      const sh = base[0];
      const marginPt = mmValue(margin) * MM_TO_PT;
      const gutterPt = mmValue(gutter) * MM_TO_PT;
      const halfW = (sw - marginPt * 2 - gutterPt) / 2;
      const usableH = sh - marginPt * 2;
      if (halfW < 20 || usableH < 20) {
        throw new Error("Margin atau gutter terlalu besar untuk ukuran lembar yang dipilih");
      }

      const out = await PDFDocument.create();
      const embedded: Array<UprightEmbed | null> = [];
      for (const page of pages) embedded.push(await tryEmbedPageUpright(out, page));

      const drawSide = (leftPage: number, rightPage: number) => {
        const sheet = out.addPage([sw, sh]);
        const halves: Array<[number, number]> = [
          [marginPt, leftPage],
          [marginPt + halfW + gutterPt, rightPage],
        ];
        for (const [x, pageNo] of halves) {
          if (pageNo < 1 || pageNo > total) continue;
          const item = embedded[pageNo - 1];
          if (!item) continue;
          const scale = Math.min(halfW / item.width, usableH / item.height);
          const w = item.width * scale;
          const h = item.height * scale;
          drawEmbeddedUpright(sheet, item, {
            x: x + (halfW - w) / 2,
            y: marginPt + (usableH - h) / 2,
            width: w,
            height: h,
          });
        }
      };

      const fronts: Array<[number, number]> = [];
      const backs: Array<[number, number]> = [];
      for (let i = 0; i < sheetCount; i++) {
        fronts.push([slots - 2 * i, 2 * i + 1]);
        backs.push([2 * i + 2, slots - 2 * i - 1]);
      }
      if (order === "sequential") {
        for (let i = 0; i < sheetCount; i++) {
          drawSide(...fronts[i]);
          drawSide(...backs[i]);
        }
      } else {
        fronts.forEach(([l, r]) => drawSide(l, r));
        backs.forEach(([l, r]) => drawSide(l, r));
      }

      return {
        name: `${name.trim() || `${baseName(file.name)}-booklet`}.pdf`,
        mime: "application/pdf",
        bytes: await out.save(),
      };
    });

  return (
    <ToolPage
      title="Booklet PDF"
      description="Susun halaman berpasangan agar bisa dicetak dua sisi, dilipat, dan dijadikan buku."
      action={result ? undefined : (
        <Button
          className="w-full"
          disabled={!file || (needsBlank && !addBlank)}
          loading={busy}
          onClick={process}
        >
          Buat booklet
        </Button>
      )}
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
            meta={
              pageCount > 0
                ? `${pageCount} halaman → ${padded} slot · ${sheets} lembar · ${sheets * 2} sisi cetak`
                : undefined
            }
            onRemove={() => {
              resetFile();
              reset();
            }}
          />
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label="Ukuran lembar" htmlFor="booklet-size">
              <Select id="booklet-size" value={sheetSize} onChange={(e) => setSheetSize(e.target.value as SheetSize)}>
                <option value="A4">A4 lanskap</option>
                <option value="Letter">Letter lanskap</option>
                <option value="A3">A3 lanskap</option>
              </Select>
            </Field>
            <Field label="Urutan halaman" htmlFor="booklet-order">
              <Select id="booklet-order" value={order} onChange={(e) => setOrder(e.target.value as Order)}>
                <option value="sequential">Berurutan (depan, belakang)</option>
                <option value="fronts">Depan dulu, lalu belakang</option>
              </Select>
            </Field>
            <Field label="Margin (mm)" htmlFor="booklet-margin">
              <Input id="booklet-margin" type="number" min={0} step={1} value={margin} onChange={(e) => setMargin(e.target.value)} />
            </Field>
            <Field label="Gutter lipatan (mm)" htmlFor="booklet-gutter">
              <Input id="booklet-gutter" type="number" min={0} step={1} value={gutter} onChange={(e) => setGutter(e.target.value)} />
            </Field>
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={addBlank} onChange={setAddBlank} label="Tambah halaman kosong otomatis" />
            <span className="text-sm">Tambah halaman kosong otomatis</span>
          </div>
          {needsBlank && !addBlank ? (
            <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
              Jumlah halaman {pageCount} bukan kelipatan 4. Aktifkan halaman kosong otomatis agar booklet bisa disusun.
            </p>
          ) : null}
          <p className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
            Cetak dua sisi dan balik pada sisi pendek (flip on short edge), lalu lipat di tengah. Untuk printer dengan
            pengaturan berbeda, pilih &ldquo;Depan dulu, lalu belakang&rdquo; dan masukkan kertas dua kali.
          </p>
          <Field label="Nama berkas keluaran" htmlFor="booklet-name">
            <Input id="booklet-name" value={name} onChange={(e) => setName(e.target.value)} />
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
          icon={<BookOpen className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai menyusun booklet"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
