import { StandardFonts, TextRenderingMode, degrees, rgb } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist";
import { loadPdf } from "./pdf";
import { ocrCanvasWords, type OcrLang } from "./ocr";
import { cleanScanCanvas } from "./scanClean";

export type SearchableOcrResult = {
  bytes: Uint8Array;
  ocrPages: number;
  skippedPages: number;
  words: number;
  /** Concatenated OCR text from the processed pages, for full-text search. */
  text: string;
};

/** WinAnsi-safe text for the standard Helvetica font. */
function cleanWord(raw: string): string {
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\u00A1-\u00FF]/g, "")
    .trim();
}

/**
 * Adds an invisible, selectable text layer to scanned pages of a PDF.
 * Pages that already contain a text layer are left untouched. The original
 * page content (images, vectors) is never rasterized or replaced.
 */
export async function addSearchableOcr(
  bytes: ArrayBuffer,
  opts: { scale: number; lang?: OcrLang; clean?: boolean; onProgress?: (message: string) => void }
): Promise<SearchableOcrResult> {
  const data = new Uint8Array(bytes.slice(0));
  const pdfjsDoc = await pdfjs.getDocument({ data }).promise;
  try {
    const doc = await loadPdf(bytes);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const total = pdfjsDoc.numPages;
    let ocrPages = 0;
    let skippedPages = 0;
    let wordCount = 0;
    const pageTexts: string[] = [];

    for (let n = 1; n <= total; n++) {
      opts.onProgress?.(`OCR halaman ${n} dari ${total}...`);
      const page = await pdfjsDoc.getPage(n);
      const content = await page.getTextContent();
      const hasText = content.items.some((item) => "str" in item && item.str.trim().length > 0);
      if (hasText) {
        skippedPages++;
        continue;
      }
      const viewport = page.getViewport({ scale: opts.scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;

      const source = opts.clean === false ? canvas : cleanScanCanvas(canvas);
      const { text, words } = await ocrCanvasWords(source, opts.lang);
      if (words.length === 0) continue;
      if (text.trim()) pageTexts.push(text.trim());

      const target = doc.getPage(n - 1);
      let drawn = 0;
      for (const w of words) {
        const text = cleanWord(w.text);
        if (!text) continue;
        const heightPx = w.y1 - w.y0;
        const widthPx = w.x1 - w.x0;
        if (heightPx <= 0 || widthPx <= 0) continue;

        const baselineY = w.y1 - heightPx * 0.12;
        const origin = viewport.convertToPdfPoint(w.x0, baselineY);
        const dir = viewport.convertToPdfPoint(w.x0 + 1, baselineY);
        const angle = Math.atan2(dir[1] - origin[1], dir[0] - origin[0]);

        const targetW = widthPx / opts.scale;
        let size = Math.max(1, (heightPx / opts.scale) * 0.9);
        const widthAtSize = font.widthOfTextAtSize(text, size);
        if (widthAtSize > targetW * 1.2 && widthAtSize > 0) {
          size = Math.max(1, size * ((targetW * 1.2) / widthAtSize));
        }

        try {
          target.drawText(text, {
            x: origin[0],
            y: origin[1],
            size,
            font,
            color: rgb(0, 0, 0),
            rotate: degrees((angle * 180) / Math.PI),
            renderMode: TextRenderingMode.Invisible,
          });
          drawn++;
          wordCount++;
        } catch {
          /* skip a word the standard font cannot encode */
        }
      }
      if (drawn > 0) ocrPages++;
    }

    if (ocrPages === 0) {
      if (skippedPages === total) {
        throw new Error("Semua halaman sudah memiliki lapisan teks - PDF ini sudah bisa dicari.");
      }
      throw new Error("OCR tidak menemukan teks di halaman yang dipindai.");
    }

    return { bytes: await doc.save(), ocrPages, skippedPages, words: wordCount, text: pageTexts.join("\n\n") };
  } finally {
    await pdfjsDoc.destroy();
  }
}
