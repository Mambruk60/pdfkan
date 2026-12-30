import { PDFDocument, type PDFEmbeddedPage, type PDFPage } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { pdfiumExtractText, pdfiumRenderPage } from "./engines/pdfium";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export type ToolOutput = { name: string; mime: string; bytes: Uint8Array };

/** pdf-lib loader shared by every tool; encrypted files open read-only. */
export async function loadPdf(bytes: ArrayBuffer): Promise<PDFDocument> {
  return PDFDocument.load(bytes, { ignoreEncryption: true });
}

/**
 * pdf.js takes ownership of the buffer it is given, so every call
 * gets a copy and the caller's bytes stay usable afterwards.
 */
function copy(bytes: ArrayBuffer): Uint8Array {
  return new Uint8Array(bytes.slice(0));
}

export async function renderPage(
  bytes: ArrayBuffer,
  pageNumber: number,
  scale = 1.4
): Promise<HTMLCanvasElement> {
  try {
    const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
    try {
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d")!;
      await page.render({ canvasContext: ctx, viewport }).promise;
      return canvas;
    } finally {
      await doc.destroy();
    }
  } catch (err) {
    // pdf.js could not render this page: fall back to the PDFium engine.
    try {
      return await pdfiumRenderPage(bytes, pageNumber, scale);
    } catch {
      throw err;
    }
  }
}

export async function renderPages(
  bytes: ArrayBuffer,
  pageNumbers: number[],
  scale = 0.6
): Promise<HTMLCanvasElement[]> {
  try {
    const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
    try {
      const out: HTMLCanvasElement[] = [];
      for (const n of pageNumbers) {
        const page = await doc.getPage(n);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext("2d")!;
        await page.render({ canvasContext: ctx, viewport }).promise;
        out.push(canvas);
      }
      return out;
    } finally {
      await doc.destroy();
    }
  } catch (err) {
    // pdf.js failed: render every requested page with PDFium instead.
    try {
      const out: HTMLCanvasElement[] = [];
      for (const n of pageNumbers) out.push(await pdfiumRenderPage(bytes, n, scale));
      return out;
    } catch {
      throw err;
    }
  }
}

export type TextEngine = "auto" | "pdfium";

function hasRealText(text: string): boolean {
  return text.replace(/--- page \d+ ---/g, "").trim().length > 0;
}

async function extractTextPdfjs(bytes: ArrayBuffer, pageNumbers?: number[]): Promise<string> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  try {
    const chunks: string[] = [];
    const pages = pageNumbers ?? Array.from({ length: doc.numPages }, (_, i) => i + 1);
    for (const n of pages) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const line = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      chunks.push(line ? `--- page ${n} ---\n${line}` : `--- page ${n} ---`);
    }
    return chunks.join("\n\n");
  } finally {
    await doc.destroy();
  }
}

/**
 * Extracts the text layer. "auto" uses pdf.js and falls back to PDFium when
 * pdf.js fails or finds no text at all; "pdfium" asks PDFium first.
 */
export async function extractText(
  bytes: ArrayBuffer,
  pageNumbers?: number[],
  engine: TextEngine = "auto"
): Promise<string> {
  if (engine === "pdfium") {
    try {
      const out = await pdfiumExtractText(bytes, pageNumbers);
      if (hasRealText(out)) return out;
    } catch {
      /* fall through to pdf.js */
    }
  }
  let out: string;
  try {
    out = await extractTextPdfjs(bytes, pageNumbers);
  } catch (err) {
    try {
      return await pdfiumExtractText(bytes, pageNumbers);
    } catch {
      throw err;
    }
  }
  if (!hasRealText(out)) {
    try {
      const alt = await pdfiumExtractText(bytes, pageNumbers);
      if (hasRealText(alt)) return alt;
    } catch {
      /* keep the pdf.js result */
    }
  }
  return out;
}

/** Renders every page and rebuilds the PDF as JPEG pages (the size fallback). */
export async function rasterizePdf(
  bytes: ArrayBuffer,
  scale: number,
  quality: number,
  filter?: string
): Promise<Uint8Array> {
  const src = await loadPdf(bytes);
  const count = src.getPageCount();
  const canvases = await renderPages(
    bytes,
    Array.from({ length: count }, (_, i) => i + 1),
    scale
  );
  const out = await PDFDocument.create();
  for (let i = 0; i < canvases.length; i++) {
    let target = canvases[i];
    if (filter) {
      const filtered = document.createElement("canvas");
      filtered.width = target.width;
      filtered.height = target.height;
      const ctx = filtered.getContext("2d")!;
      ctx.filter = filter;
      ctx.drawImage(target, 0, 0);
      target = filtered;
    }
    const blob = await new Promise<Blob>((res) => target.toBlob((b) => res(b!), "image/jpeg", quality));
    const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const { width, height } = src.getPage(i).getSize();
    const page = out.addPage([width, height]);
    page.drawImage(img, { x: 0, y: 0, width, height });
  }
  return out.save();
}

export type ExtractedImage = { id: string; width: number; height: number; blob: Blob };

/** Pulls the original embedded images out of a PDF via pdf.js operator lists. */
export async function extractImages(bytes: ArrayBuffer): Promise<ExtractedImage[]> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  const out: ExtractedImage[] = [];
  const seen = new Set<string>();
  try {
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const ops = await page.getOperatorList();
      for (let i = 0; i < ops.fnArray.length; i++) {
        const fn = ops.fnArray[i];
        if (fn !== pdfjs.OPS.paintImageXObject) continue;
        const name = String(ops.argsArray[i][0]);
        const key = `${name}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const img = await new Promise<PdfJsImage | null>((resolve) => {
          try {
            const sync = page.objs.get(name, resolve) as PdfJsImage | undefined;
            if (sync) resolve(sync);
          } catch {
            resolve(null);
          }
        });
        if (!img) continue;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;
        if (img.bitmap) {
          canvas.width = img.bitmap.width;
          canvas.height = img.bitmap.height;
          ctx.drawImage(img.bitmap, 0, 0);
        } else if (img.data && img.width && img.height) {
          canvas.width = img.width;
          canvas.height = img.height;
          const rgba = toRgba(img);
          if (!rgba) continue;
          const data = new Uint8ClampedArray(rgba.length);
          data.set(rgba);
          ctx.putImageData(new ImageData(data, img.width, img.height), 0, 0);
        } else {
          continue;
        }
        const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/png"));
        out.push({ id: name, width: canvas.width, height: canvas.height, blob });
      }
    }
    return out;
  } finally {
    await doc.destroy();
  }
}

type PdfJsImage = {
  width?: number;
  height?: number;
  kind?: number;
  data?: Uint8ClampedArray | Uint8Array;
  bitmap?: ImageBitmap;
};

/** pdf.js image kinds: 2 = RGB, 3 = RGBA. Grayscale/mask kinds are skipped. */
function toRgba(img: PdfJsImage): Uint8ClampedArray | null {
  if (!img.data || !img.width || !img.height) return null;
  if (img.kind === 3) {
    return img.data instanceof Uint8ClampedArray ? img.data : new Uint8ClampedArray(img.data);
  }
  if (img.kind === 2) {
    const n = img.width * img.height;
    const out = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) {
      out[i * 4] = img.data[i * 3];
      out[i * 4 + 1] = img.data[i * 3 + 1];
      out[i * 4 + 2] = img.data[i * 3 + 2];
      out[i * 4 + 3] = 255;
    }
    return out;
  }
  return null;
}

/** Page count through pdf.js, which tolerates more broken files than pdf-lib. */
export async function pdfJsPageCount(bytes: ArrayBuffer): Promise<number> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  try {
    return doc.numPages;
  } finally {
    await doc.destroy();
  }
}

/* ---------- geometry helpers shared by the advanced tools ---------- */

export const MM_TO_PT = 72 / 25.4;

export type PdfBox = { x: number; y: number; width: number; height: number };

/** Size of a page as a viewer shows it (crop box + rotation applied). */
export function pageDisplaySize(page: PDFPage): { width: number; height: number } {
  const box = page.getCropBox();
  const rot = ((page.getRotation().angle % 360) + 360) % 360;
  return rot === 90 || rot === 270
    ? { width: box.height, height: box.width }
    : { width: box.width, height: box.height };
}

export type UprightEmbed = { embedded: PDFEmbeddedPage; width: number; height: number };

/**
 * Embeds a page as an XObject oriented the way a viewer shows it: crop box
 * applied and /Rotate baked into the form matrix. Draw the result with
 * drawEmbeddedUpright (or drawPage using xScale = w / width, yScale = h / height).
 */
export async function embedPageUpright(target: PDFDocument, page: PDFPage): Promise<UprightEmbed> {
  const box = page.getCropBox();
  const left = box.x;
  const bottom = box.y;
  const right = box.x + box.width;
  const top = box.y + box.height;
  const rot = ((page.getRotation().angle % 360) + 360) % 360;
  let matrix: [number, number, number, number, number, number];
  let width: number;
  let height: number;
  if (rot === 90) {
    matrix = [0, -1, 1, 0, -bottom, right];
    width = box.height;
    height = box.width;
  } else if (rot === 180) {
    matrix = [-1, 0, 0, -1, right, top];
    width = box.width;
    height = box.height;
  } else if (rot === 270) {
    matrix = [0, 1, -1, 0, top, -left];
    width = box.height;
    height = box.width;
  } else {
    matrix = [1, 0, 0, 1, -left, -bottom];
    width = box.width;
    height = box.height;
  }
  const embedded = await target.embedPage(page, { left, bottom, right, top }, matrix);
  return { embedded, width, height };
}

/** Like embedPageUpright, but blank pages without a content stream yield null. */
export async function tryEmbedPageUpright(target: PDFDocument, page: PDFPage): Promise<UprightEmbed | null> {
  try {
    return await embedPageUpright(target, page);
  } catch {
    return null;
  }
}

export function drawEmbeddedUpright(
  page: PDFPage,
  item: UprightEmbed,
  box: { x: number; y: number; width: number; height: number }
): void {
  page.drawPage(item.embedded, {
    x: box.x,
    y: box.y,
    xScale: box.width / item.width,
    yScale: box.height / item.height,
  });
}

export type VisualMargins = { top: number; right: number; bottom: number; left: number };

/** Crops a page by margins measured in visual orientation (respects /Rotate). */
export function setVisualCropBox(page: PDFPage, m: VisualMargins): void {
  const b = page.getCropBox();
  const rot = ((page.getRotation().angle % 360) + 360) % 360;
  let x = b.x;
  let y = b.y;
  let w = b.width;
  let h = b.height;
  if (rot === 90) {
    x = b.x + m.top;
    y = b.y + m.left;
    w = b.width - m.top - m.bottom;
    h = b.height - m.left - m.right;
  } else if (rot === 180) {
    x = b.x + m.right;
    y = b.y + m.top;
    w = b.width - m.left - m.right;
    h = b.height - m.top - m.bottom;
  } else if (rot === 270) {
    x = b.x + m.bottom;
    y = b.y + m.right;
    w = b.width - m.top - m.bottom;
    h = b.height - m.left - m.right;
  } else {
    x = b.x + m.left;
    y = b.y + m.bottom;
    w = b.width - m.left - m.right;
    h = b.height - m.top - m.bottom;
  }
  if (w <= 4 || h <= 4) {
    throw new Error("Margin terlalu besar - halaman tidak menyisakan area yang cukup");
  }
  page.setCropBox(x, y, w, h);
}

export type ScanProgress = (done: number, total: number) => void;

/**
 * Finds the bounding box of non-white pixels on each requested page.
 * Coordinates come back in PDF user space, ready for page.setCropBox().
 */
export async function detectContentBoxes(
  bytes: ArrayBuffer,
  pageNumbers: number[],
  scale = 0.7,
  paddingPt = 0,
  onProgress?: ScanProgress
): Promise<Map<number, PdfBox | null>> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  const out = new Map<number, PdfBox | null>();
  try {
    for (let idx = 0; idx < pageNumbers.length; idx++) {
      const n = pageNumbers[idx];
      onProgress?.(idx + 1, pageNumbers.length);
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let minX = width;
      let minY = height;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          if (data[i] < 247 || data[i + 1] < 247 || data[i + 2] < 247) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0) {
        out.set(n, null);
        continue;
      }
      const p1 = viewport.convertToPdfPoint(minX, minY);
      const p2 = viewport.convertToPdfPoint(maxX + 1, maxY + 1);
      const view = page.view;
      const vx0 = Math.min(view[0], view[2]);
      const vy0 = Math.min(view[1], view[3]);
      const vx1 = Math.max(view[0], view[2]);
      const vy1 = Math.max(view[1], view[3]);
      const x0 = Math.max(vx0, Math.min(p1[0], p2[0]) - paddingPt);
      const y0 = Math.max(vy0, Math.min(p1[1], p2[1]) - paddingPt);
      const x1 = Math.min(vx1, Math.max(p1[0], p2[0]) + paddingPt);
      const y1 = Math.min(vy1, Math.max(p1[1], p2[1]) + paddingPt);
      out.set(n, x1 > x0 && y1 > y0 ? { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } : null);
    }
    return out;
  } finally {
    await doc.destroy();
  }
}

/** Detects pages that have neither a text layer nor visible ink. */
export async function detectBlankPages(
  bytes: ArrayBuffer,
  onProgress?: ScanProgress,
  scale = 0.4
): Promise<number[]> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  const blank: number[] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      onProgress?.(n, doc.numPages);
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      if (content.items.some((item) => "str" in item && item.str.trim().length > 0)) continue;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let ink = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] < 240 || data[i + 1] < 240 || data[i + 2] < 240) ink++;
      }
      if (ink / (data.length / 4) < 0.002) blank.push(n);
    }
    return blank;
  } finally {
    await doc.destroy();
  }
}

/**
 * Extracts text lines page by page (no paragraph merging), used by the
 * comparison tool. Empty lines are dropped.
 */
export async function extractPageLines(bytes: ArrayBuffer): Promise<string[][]> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  try {
    const pages: string[][] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      type Frag = { str: string; x: number; y: number; w: number; h: number };
      const frags: Frag[] = [];
      for (const item of content.items) {
        if (!("str" in item)) continue;
        if (!item.str.trim()) continue;
        const t = item.transform;
        frags.push({
          str: item.str,
          x: t[4],
          y: t[5],
          w: item.width,
          h: Math.hypot(t[2], t[3]) || 10,
        });
      }
      if (frags.length === 0) {
        pages.push([]);
        continue;
      }
      const lines: { y: number; h: number; parts: Frag[] }[] = [];
      for (const f of frags) {
        let best: { y: number; h: number; parts: Frag[] } | null = null;
        let bestDist = Infinity;
        const tol = Math.max(2.5, f.h * 0.5);
        for (const line of lines) {
          const d = Math.abs(line.y - f.y);
          if (d <= Math.max(tol, line.h * 0.5) && d < bestDist) {
            best = line;
            bestDist = d;
          }
        }
        if (best) {
          best.parts.push(f);
          best.y = (best.y * (best.parts.length - 1) + f.y) / best.parts.length;
          best.h = Math.max(best.h, f.h);
        } else {
          lines.push({ y: f.y, h: f.h, parts: [f] });
        }
      }
      lines.sort((a, b) => b.y - a.y);
      const out: string[] = [];
      for (const line of lines) {
        const parts = [...line.parts].sort((a, b) => a.x - b.x);
        let text = "";
        let endX: number | null = null;
        for (const part of parts) {
          if (endX !== null) {
            const gap = part.x - endX;
            if (gap > part.h * 0.18 && !text.endsWith(" ") && !part.str.startsWith(" ")) text += " ";
          }
          text += part.str;
          endX = part.x + part.w;
        }
        const clean = text.replace(/\s+/g, " ").trim();
        if (clean) out.push(clean);
      }
      pages.push(out);
    }
    return pages;
  } finally {
    await doc.destroy();
  }
}

/**
 * Extracts text page by page, grouped into lines and paragraphs with a
 * vertical-gap heuristic. Good enough for a clean Word export.
 */
export async function extractParagraphs(bytes: ArrayBuffer): Promise<string[][]> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  try {
    const pages: string[][] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      type Frag = { str: string; x: number; y: number; w: number; h: number };
      const frags: Frag[] = [];
      for (const item of content.items) {
        if (!("str" in item)) continue;
        if (!item.str.trim()) continue;
        const t = item.transform;
        frags.push({
          str: item.str,
          x: t[4],
          y: t[5],
          w: item.width,
          h: Math.hypot(t[2], t[3]) || 10,
        });
      }
      if (frags.length === 0) {
        pages.push([]);
        continue;
      }
      const lines: { y: number; h: number; parts: Frag[] }[] = [];
      for (const f of frags) {
        let best: { y: number; h: number; parts: Frag[] } | null = null;
        let bestDist = Infinity;
        const tol = Math.max(2.5, f.h * 0.5);
        for (const line of lines) {
          const d = Math.abs(line.y - f.y);
          if (d <= Math.max(tol, line.h * 0.5) && d < bestDist) {
            best = line;
            bestDist = d;
          }
        }
        if (best) {
          best.parts.push(f);
          best.y = (best.y * (best.parts.length - 1) + f.y) / best.parts.length;
          best.h = Math.max(best.h, f.h);
        } else {
          lines.push({ y: f.y, h: f.h, parts: [f] });
        }
      }
      lines.sort((a, b) => b.y - a.y);
      const lineTexts = lines
        .map((line) => {
          const parts = [...line.parts].sort((a, b) => a.x - b.x);
          let text = "";
          let endX: number | null = null;
          for (const part of parts) {
            if (endX !== null) {
              const gap = part.x - endX;
              if (gap > part.h * 0.18 && !text.endsWith(" ") && !part.str.startsWith(" ")) text += " ";
            }
            text += part.str;
            endX = part.x + part.w;
          }
          return { y: line.y, h: line.h, text: text.replace(/\s+/g, " ").trim() };
        })
        .filter((line) => line.text.length > 0);

      const paragraphs: string[] = [];
      let cur = "";
      let prev: { y: number; h: number } | null = null;
      for (const line of lineTexts) {
        if (prev) {
          const gap = prev.y - line.y;
          const ref = Math.max(prev.h, line.h, 6);
          if (gap > ref * 1.65) {
            if (cur) paragraphs.push(cur);
            cur = line.text;
          } else {
            cur = cur ? `${cur} ${line.text}` : line.text;
          }
        } else {
          cur = line.text;
        }
        prev = line;
      }
      if (cur) paragraphs.push(cur);
      pages.push(paragraphs);
    }
    return pages;
  } finally {
    await doc.destroy();
  }
}
