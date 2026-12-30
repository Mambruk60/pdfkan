import * as pdfjs from "pdfjs-dist";

export type TableBlock = { page: number; rows: string[][] };

type RawItem = { str?: string; transform?: number[]; width?: number };

/** Text-only heuristic: rows by baseline, columns split on wide horizontal gaps. */
function heuristicTables(items: Array<{ str: string; x: number; y: number; w: number; h: number }>): string[][] {
  const out: string[][] = [];
  if (items.length === 0) return out;
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: Array<{ y: number; h: number; items: typeof items }> = [];
  for (const it of sorted) {
    const last = rows[rows.length - 1];
    if (last && Math.abs(last.y - it.y) <= Math.max(2, Math.min(last.h, it.h) * 0.45)) {
      last.items.push(it);
      last.h = Math.max(last.h, it.h);
    } else {
      rows.push({ y: it.y, h: it.h, items: [it] });
    }
  }
  let current: string[][] = [];
  for (const row of rows) {
    const line = [...row.items].sort((a, b) => a.x - b.x);
    const cells: string[] = [];
    let cur = "";
    let prevEnd = -Infinity;
    for (const it of line) {
      const gap = it.x - prevEnd;
      if (!cur) {
        cur = it.str;
      } else if (gap > Math.max(7, it.h * 0.55)) {
        cells.push(cur);
        cur = it.str;
      } else {
        cur = `${cur} ${it.str}`;
      }
      prevEnd = it.x + it.w;
    }
    if (cur) cells.push(cur);
    if (cells.length >= 2) current.push(cells);
    else {
      if (current.length >= 2) out.push(...current);
      current = [];
    }
  }
  if (current.length >= 2) out.push(...current);
  return out;
}

type HLine = { y: number; x0: number; x1: number; thickness: number };
type VLine = { x: number; y0: number; y1: number; thickness: number };

/** Finds long thin horizontal / vertical dark runs (ruled table lines) in a page bitmap. */
function detectLines(data: Uint8ClampedArray, w: number, h: number): { hs: HLine[]; vs: VLine[] } {
  const dark = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const lum = (data[i] * 299 + data[i + 1] * 587 + data[i + 2] * 114) / 1000;
    dark[p] = lum < 190 ? 1 : 0;
  }

  // horizontal runs
  const minH = Math.max(30, Math.floor(w * 0.08));
  const hr: Array<{ y: number; x0: number; x1: number }> = [];
  for (let y = 0; y < h; y++) {
    let x = 0;
    const row = y * w;
    while (x < w) {
      if (!dark[row + x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < w && dark[row + x]) x++;
      if (x - start >= minH) hr.push({ y, x0: start, x1: x - 1 });
    }
  }
  const hClusters: Array<{ ySum: number; n: number; x0: number; x1: number }> = [];
  for (const r of hr) {
    const c = hClusters.find(
      (k) => Math.abs(k.ySum / k.n - r.y) <= 3 && Math.min(k.x1, r.x1) - Math.max(k.x0, r.x0) >= 0.5 * (r.x1 - r.x0)
    );
    if (c) {
      c.ySum += r.y;
      c.n++;
      c.x0 = Math.min(c.x0, r.x0);
      c.x1 = Math.max(c.x1, r.x1);
    } else {
      hClusters.push({ ySum: r.y, n: 1, x0: r.x0, x1: r.x1 });
    }
  }
  const hs: HLine[] = hClusters
    .filter((c) => c.n <= 6)
    .map((c) => ({ y: Math.round(c.ySum / c.n), x0: c.x0, x1: c.x1, thickness: c.n }));

  // vertical runs
  const minV = Math.max(24, Math.floor(h * 0.02));
  const vr: Array<{ x: number; y0: number; y1: number }> = [];
  for (let x = 0; x < w; x++) {
    let y = 0;
    while (y < h) {
      if (!dark[y * w + x]) {
        y++;
        continue;
      }
      const start = y;
      while (y < h && dark[y * w + x]) y++;
      if (y - start >= minV) vr.push({ x, y0: start, y1: y - 1 });
    }
  }
  const vClusters: Array<{ xSum: number; n: number; y0: number; y1: number }> = [];
  for (const r of vr) {
    const c = vClusters.find(
      (k) => Math.abs(k.xSum / k.n - r.x) <= 3 && Math.min(k.y1, r.y1) - Math.max(k.y0, r.y0) >= 0.5 * (r.y1 - r.y0)
    );
    if (c) {
      c.xSum += r.x;
      c.n++;
      c.y0 = Math.min(c.y0, r.y0);
      c.y1 = Math.max(c.y1, r.y1);
    } else {
      vClusters.push({ xSum: r.x, n: 1, y0: r.y0, y1: r.y1 });
    }
  }
  const vs: VLine[] = vClusters
    .filter((c) => c.n <= 6)
    .map((c) => ({ x: Math.round(c.xSum / c.n), y0: c.y0, y1: c.y1, thickness: c.n }));
  return { hs, vs };
}

/**
 * Ruled-grid table extraction: detects table lines from a rendered page,
 * builds the row/column grid and assigns text items to cells (empty cells kept).
 */
async function gridTables(
  page: pdfjs.PDFPageProxy,
  rawItems: RawItem[],
  pageNumber: number,
  scale: number
): Promise<TableBlock[]> {
  const viewport = page.getViewport({ scale });
  const w = Math.max(1, Math.ceil(viewport.width));
  const h = Math.max(1, Math.ceil(viewport.height));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  await page.render({ canvasContext: ctx, viewport }).promise;
  const data = ctx.getImageData(0, 0, w, h).data;

  const { hs, vs } = detectLines(data, w, h);
  if (hs.length < 2 || vs.length < 2) return [];

  const mapped = rawItems
    .filter((it) => (it.str ?? "").trim() !== "" && it.transform)
    .map((it) => {
      const t = it.transform!;
      const [vx, vy] = viewport.convertToViewportPoint(t[4], t[5]);
      const fh = Math.hypot(t[2], t[3]) * scale || 10 * scale;
      return { str: (it.str ?? "").trim(), x: vx, y: vy - fh * 0.35, w: (it.width ?? 0) * scale, h: fh };
    });

  const usedH = new Set<number>();
  const usedV = new Set<number>();
  const blocks: TableBlock[] = [];
  const order = hs.map((_, i) => i).sort((a, b) => hs[b].x1 - hs[b].x0 - (hs[a].x1 - hs[a].x0));

  for (const hi of order) {
    if (usedH.has(hi) || blocks.length >= 6) continue;
    const h = hs[hi];
    const crossing = vs
      .map((v, vi) => ({ v, vi }))
      .filter(({ v, vi }) => !usedV.has(vi) && v.x >= h.x0 - 4 && v.x <= h.x1 + 4 && v.y0 <= h.y + 4 && v.y1 >= h.y - 4);
    if (crossing.length < 2) continue;

    let xMin = Math.min(h.x0, ...crossing.map((c) => c.v.x));
    let xMax = Math.max(h.x1, ...crossing.map((c) => c.v.x));
    let yMin = Math.min(...crossing.map((c) => c.v.y0));
    let yMax = Math.max(...crossing.map((c) => c.v.y1));
    const width = xMax - xMin;
    const widthTol = Math.max(8, width * 0.15);

    const rowsH = hs
      .map((hl, i) => ({ hl, i }))
      .filter(
        ({ hl, i }) => !usedH.has(i) && hl.y >= yMin - 4 && hl.y <= yMax + 4 && hl.x0 <= xMin + widthTol && hl.x1 >= xMax - widthTol
      );
    if (rowsH.length < 2) continue;
    yMin = Math.min(...rowsH.map((r) => r.hl.y));
    yMax = Math.max(...rowsH.map((r) => r.hl.y));
    const height = yMax - yMin;

    const colsV = vs
      .map((v, i) => ({ v, i }))
      .filter(({ v, i }) => !usedV.has(i) && v.x >= xMin - 4 && v.x <= xMax + 4 && v.y0 <= yMax - height * 0.2 && v.y1 >= yMin + height * 0.2);
    if (colsV.length < 2) continue;

    const xs = [...new Set(colsV.map((c) => c.v.x))].sort((a, b) => a - b);
    const ys = [...new Set(rowsH.map((r) => r.hl.y))].sort((a, b) => a - b);
    if (xs.length < 2 || ys.length < 2) continue;
    rowsH.forEach((r) => usedH.add(r.i));
    colsV.forEach((c) => usedV.add(c.i));

    const nRows = ys.length - 1;
    const nCols = xs.length - 1;
    const cells: Array<Array<Array<{ x: number; s: string }>>> = Array.from({ length: nRows }, () =>
      Array.from({ length: nCols }, () => [])
    );
    for (const it of mapped) {
      const cx = it.x + it.w / 2;
      const cy = it.y;
      if (cx < xs[0] || cx > xs[xs.length - 1] || cy < ys[0] || cy > ys[ys.length - 1]) continue;
      let ci = 0;
      while (ci < nCols - 1 && cx >= xs[ci + 1]) ci++;
      let ri = 0;
      while (ri < nRows - 1 && cy >= ys[ri + 1]) ri++;
      cells[ri][ci].push({ x: it.x, s: it.str });
    }
    const rows = cells.map((row) =>
      row.map((list) =>
        list
          .sort((a, b) => a.x - b.x)
          .map((o) => o.s)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim()
      )
    );
    if (rows.length >= 2 && rows.some((r) => r.filter((c) => c).length >= 2)) {
      blocks.push({ page: pageNumber, rows });
    }
  }
  return blocks;
}

/**
 * Heuristic table extraction. Pages with ruled (vector) table lines use the
 * detected row/column grid (empty cells preserved); other pages fall back to
 * grouping text by baseline and splitting columns on wide horizontal gaps.
 */
export async function extractTables(bytes: ArrayBuffer): Promise<TableBlock[]> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  try {
    const blocks: TableBlock[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const raw = content.items as unknown as RawItem[];

      let grid: TableBlock[] = [];
      try {
        grid = await gridTables(page, raw, n, 1.5);
      } catch {
        grid = [];
      }
      if (grid.length > 0) {
        blocks.push(...grid);
        continue;
      }

      const items = raw
        .filter((i) => (i.str ?? "").trim() !== "" && i.transform)
        .map((i) => {
          const t = i.transform!;
          return {
            str: (i.str ?? "").trim(),
            x: t[4],
            y: t[5],
            w: i.width ?? 0,
            h: Math.hypot(t[2], t[3]) || 10,
          };
        });
      const rows = heuristicTables(items);
      if (rows.length > 0) blocks.push({ page: n, rows });
    }
    return blocks;
  } finally {
    await doc.destroy();
  }
}

function csvCell(v: string): string {
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function tablesToCsv(blocks: TableBlock[]): string {
  return blocks.map((b) => b.rows.map((row) => row.map(csvCell).join(",")).join("\n")).join("\n\n") + "\n";
}
