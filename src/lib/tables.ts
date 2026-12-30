import * as pdfjs from "pdfjs-dist";

export type TableBlock = { page: number; rows: string[][] };

/**
 * Heuristic table extraction: text items are grouped into rows by baseline,
 * and columns split where the horizontal gap is clearly wider than normal
 * word spacing. Works best on text-based PDFs with simple grid tables.
 */
export async function extractTables(bytes: ArrayBuffer): Promise<TableBlock[]> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  try {
    const blocks: TableBlock[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const raw = content.items as unknown as Array<{ str?: string; transform?: number[]; width?: number }>;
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
      if (items.length === 0) continue;

      // rows: group by baseline (PDF y grows upward, so sort descending)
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
      const flush = () => {
        if (current.length >= 2) blocks.push({ page: n, rows: current });
        current = [];
      };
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
        else flush();
      }
      flush();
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
