import { StandardFonts, rgb } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist";
import { loadPdf } from "./pdf";
import { baseName } from "./utils";

export type TextPlacement = {
  id: string;
  kind: "text";
  page: number;
  xPct: number;
  yPct: number;
  text: string;
  size: number;
  color: string;
};
export type ImagePlacement = {
  id: string;
  kind: "image";
  page: number;
  xPct: number;
  yPct: number;
  wPct: number;
  dataUrl: string;
  mime: string;
};
export type ShapePlacement = {
  id: string;
  kind: "highlight" | "box";
  page: number;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  color: string;
};
export type Placement = TextPlacement | ImagePlacement | ShapePlacement;

function hexToRgb(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const n = m ? parseInt(m[1], 16) : 0x111111;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function dataUrlBytes(dataUrl: string): Uint8Array {
  const bin = atob(dataUrl.split(",")[1] ?? "");
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Bakes text, image, highlight and box overlays into the pages of a PDF. */
export async function applyPlacements(bytes: ArrayBuffer, placements: Placement[]): Promise<Uint8Array> {
  const doc = await loadPdf(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const p of placements) {
    const page = doc.getPage(p.page - 1);
    const { width: pw, height: ph } = page.getSize();
    if (p.kind === "text") {
      const size = Math.max(6, Math.min(96, p.size));
      const color = hexToRgb(p.color);
      const top = ph - (p.yPct / 100) * ph;
      p.text.split("\n").forEach((line, i) => {
        page.drawText(line, {
          x: (p.xPct / 100) * pw,
          y: top - size - i * size * 1.25,
          size,
          font,
          color,
        });
      });
    } else if (p.kind === "image") {
      const img =
        p.mime === "image/jpeg" ? await doc.embedJpg(dataUrlBytes(p.dataUrl)) : await doc.embedPng(dataUrlBytes(p.dataUrl));
      const w = (p.wPct / 100) * pw;
      const h = w * (img.height / img.width);
      page.drawImage(img, {
        x: (p.xPct / 100) * pw,
        y: ph - (p.yPct / 100) * ph - h,
        width: w,
        height: h,
      });
    } else {
      const w = (p.wPct / 100) * pw;
      const h = (p.hPct / 100) * ph;
      const x = (p.xPct / 100) * pw;
      const y = ph - (p.yPct / 100) * ph - h;
      if (p.kind === "highlight") {
        page.drawRectangle({ x, y, width: w, height: h, color: hexToRgb(p.color), opacity: 0.35 });
      } else {
        page.drawRectangle({ x, y, width: w, height: h, borderColor: hexToRgb(p.color), borderWidth: 1.5 });
      }
    }
  }
  return doc.save();
}

export type TextSearchMatch = { page: number; count: number; snippet: string };
export type TextSearchRect = { xPct: number; yPct: number; wPct: number; hPct: number };
export type TextSearchResult = { matches: TextSearchMatch[]; rectsByPage: Record<number, TextSearchRect[]> };

/** Case-insensitive search over the text layer with per-page counts, snippets and highlight boxes. */
export async function findText(bytes: ArrayBuffer, query: string): Promise<TextSearchResult> {
  const q = query.trim().toLowerCase();
  if (!q) return { matches: [], rectsByPage: {} };
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  try {
    const matches: TextSearchMatch[] = [];
    const rectsByPage: Record<number, TextSearchRect[]> = {};
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const items = content.items as unknown as Array<{ str?: string; transform?: number[]; width?: number }>;
      const line = items
        .map((i) => i.str ?? "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      const lower = line.toLowerCase();
      let count = 0;
      let first = -1;
      let idx = lower.indexOf(q);
      while (idx !== -1) {
        if (first === -1) first = idx;
        count++;
        idx = lower.indexOf(q, idx + q.length);
      }
      if (count === 0) continue;
      const from = Math.max(0, first - 30);
      const to = Math.min(line.length, first + q.length + 40);
      const snippet = `${from > 0 ? "…" : ""}${line.slice(from, to)}${to < line.length ? "…" : ""}`;
      matches.push({ page: n, count, snippet });

      const vp = page.getViewport({ scale: 1 });
      const rects: TextSearchRect[] = [];
      for (const item of items) {
        if (!item.str || !item.transform) continue;
        if (!item.str.toLowerCase().includes(q)) continue;
        const t = item.transform;
        const h = Math.hypot(t[2], t[3]) || 10;
        const [x1, y1, x2, y2] = vp.convertToViewportRectangle([
          t[4],
          t[5],
          t[4] + (item.width ?? 0),
          t[5] + h * 1.15,
        ]);
        rects.push({
          xPct: (Math.min(x1, x2) / vp.width) * 100,
          yPct: (Math.min(y1, y2) / vp.height) * 100,
          wPct: (Math.abs(x2 - x1) / vp.width) * 100,
          hPct: (Math.abs(y2 - y1) / vp.height) * 100,
        });
      }
      if (rects.length > 0) rectsByPage[n] = rects;
    }
    return { matches, rectsByPage };
  } finally {
    await doc.destroy();
  }
}

export function editedName(original: string): string {
  return `${baseName(original)}-diedit.pdf`;
}
