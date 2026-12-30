import { useEffect, useState } from "react";
import { PanelTop } from "lucide-react";
import { StandardFonts, rgb, type PDFPage } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { MM_TO_PT, loadPdf } from "../lib/pdf";
import { baseName } from "../lib/utils";

function mmValue(s: string): number {
  const v = parseFloat(s.replace(",", "."));
  return Number.isFinite(v) ? Math.max(0, v) : 0;
}

function fillTemplate(tpl: string, n: number, total: number, title: string, date: string): string {
  return tpl
    .replace(/\{page\}/g, String(n))
    .replace(/\{pages\}/g, String(total))
    .replace(/\{title\}/g, title)
    .replace(/\{date\}/g, date);
}

export default function HeaderFooterTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [headerLeft, setHeaderLeft] = useState("");
  const [headerCenter, setHeaderCenter] = useState("");
  const [headerRight, setHeaderRight] = useState("");
  const [footerLeft, setFooterLeft] = useState("");
  const [footerCenter, setFooterCenter] = useState("{page} / {pages}");
  const [footerRight, setFooterRight] = useState("");
  const [size, setSize] = useState("9");
  const [margin, setMargin] = useState("12");
  const [skipFirst, setSkipFirst] = useState(false);
  const [name, setName] = useState("header-footer");
  const { busy, result, run, reset } = useProcessor({ id: "header-footer", name: "Header & Footer" });

  useEffect(() => {
    if (file) setName(`${baseName(file.name)}-header-footer`);
  }, [file]);

  const hasAny = [headerLeft, headerCenter, headerRight, footerLeft, footerCenter, footerRight].some(
    (t) => t.trim().length > 0
  );

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (!hasAny) throw new Error("Isi minimal satu kolom header atau footer");
      const doc = await loadPdf(file.bytes);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const sizePt = Math.max(6, Math.min(24, parseInt(size, 10) || 9));
      const marginPt = mmValue(margin) * MM_TO_PT;
      const title = doc.getTitle() || baseName(file.name);
      const date = new Date().toISOString().slice(0, 10);
      const total = doc.getPageCount();

      const put = (page: PDFPage, text: string, x: number, y: number) => {
        try {
          page.drawText(text, { x, y, size: sizePt, font, color: rgb(0.35, 0.35, 0.35) });
        } catch {
          throw new Error("Header atau footer berisi karakter yang tidak didukung font standar");
        }
      };

      doc.getPages().forEach((page, i) => {
        const n = i + 1;
        if (skipFirst && n === 1) return;
        const { width, height } = page.getSize();
        if (marginPt * 2 >= height || marginPt * 2 >= width) {
          throw new Error("Margin terlalu besar untuk ukuran halaman ini");
        }
        const row = (left: string, center: string, right: string, y: number) => {
          if (left.trim()) put(page, fillTemplate(left, n, total, title, date), marginPt, y);
          if (center.trim()) {
            const text = fillTemplate(center, n, total, title, date);
            const w = font.widthOfTextAtSize(text, sizePt);
            put(page, text, (width - w) / 2, y);
          }
          if (right.trim()) {
            const text = fillTemplate(right, n, total, title, date);
            const w = font.widthOfTextAtSize(text, sizePt);
            put(page, text, width - marginPt - w, y);
          }
        };
        row(headerLeft, headerCenter, headerRight, height - marginPt - sizePt);
        row(footerLeft, footerCenter, footerRight, marginPt);
      });

      return {
        name: `${name.trim() || `${baseName(file.name)}-header-footer`}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Header & Footer"
      description="Tambahkan teks header dan footer di setiap halaman, lengkap dengan nomor halaman dan tanggal."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || !hasAny} loading={busy} onClick={process}>
          Terapkan header &amp; footer
        </Button>
      )}
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
            onRemove={() => {
              resetFile();
              reset();
            }}
          />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Header</p>
          <div className="grid gap-x-4 sm:grid-cols-3">
            <Field label="Header kiri" htmlFor="hf-hl">
              <Input id="hf-hl" value={headerLeft} onChange={(e) => setHeaderLeft(e.target.value)} placeholder="Kosong" />
            </Field>
            <Field label="Header tengah" htmlFor="hf-hc">
              <Input id="hf-hc" value={headerCenter} onChange={(e) => setHeaderCenter(e.target.value)} placeholder="Kosong" />
            </Field>
            <Field label="Header kanan" htmlFor="hf-hr">
              <Input id="hf-hr" value={headerRight} onChange={(e) => setHeaderRight(e.target.value)} placeholder="Kosong" />
            </Field>
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Footer</p>
          <div className="grid gap-x-4 sm:grid-cols-3">
            <Field label="Footer kiri" htmlFor="hf-fl">
              <Input id="hf-fl" value={footerLeft} onChange={(e) => setFooterLeft(e.target.value)} placeholder="Kosong" />
            </Field>
            <Field label="Footer tengah" htmlFor="hf-fc">
              <Input id="hf-fc" value={footerCenter} onChange={(e) => setFooterCenter(e.target.value)} placeholder="Kosong" />
            </Field>
            <Field label="Footer kanan" htmlFor="hf-fr">
              <Input id="hf-fr" value={footerRight} onChange={(e) => setFooterRight(e.target.value)} placeholder="Kosong" />
            </Field>
          </div>
          <p className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
            Placeholder: <code>{"{page}"}</code> nomor halaman, <code>{"{pages}"}</code> jumlah halaman,{" "}
            <code>{"{title}"}</code> judul dokumen, <code>{"{date}"}</code> tanggal hari ini.
          </p>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label="Ukuran font (pt)" htmlFor="hf-size">
              <Input id="hf-size" type="number" min={6} max={24} value={size} onChange={(e) => setSize(e.target.value)} />
            </Field>
            <Field label="Margin (mm)" htmlFor="hf-margin">
              <Input id="hf-margin" type="number" min={0} step={1} value={margin} onChange={(e) => setMargin(e.target.value)} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={skipFirst}
              onChange={(e) => setSkipFirst(e.target.checked)}
              className="accent-accent-strong"
            />
            Lewati halaman pertama
          </label>
          <Field label="Nama berkas keluaran" htmlFor="hf-name">
            <Input id="hf-name" value={name} onChange={(e) => setName(e.target.value)} />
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
          icon={<PanelTop className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai menambah header dan footer"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
