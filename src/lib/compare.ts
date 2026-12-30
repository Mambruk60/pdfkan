import { extractPageLines } from "./pdf";

export type PageComparison = {
  page: number;
  status: "same" | "changed" | "added" | "removed";
  added: string[];
  removed: string[];
};

export type CompareResult = {
  pagesA: number;
  pagesB: number;
  identical: boolean;
  changedPages: number;
  pages: PageComparison[];
};

function normalize(line: string): string {
  return line.replace(/\s+/g, " ").trim();
}

function diffLines(a: string[], b: string[]): { added: string[]; removed: string[] } {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length - 1;
  let endB = b.length - 1;
  while (endA >= start && endB >= start && a[endA] === b[endB]) {
    endA--;
    endB--;
  }
  const midA = a.slice(start, endA + 1);
  const midB = b.slice(start, endB + 1);
  if (midA.length === 0) return { added: midB, removed: [] };
  if (midB.length === 0) return { added: [], removed: midA };

  // Keep the DP table small for huge pages: fall back to a multiset diff.
  if (midA.length > 400 || midB.length > 400) {
    const counts = new Map<string, number>();
    for (const line of midA) counts.set(line, (counts.get(line) ?? 0) + 1);
    const added: string[] = [];
    for (const line of midB) {
      const c = counts.get(line) ?? 0;
      if (c > 0) counts.set(line, c - 1);
      else added.push(line);
    }
    const removed: string[] = [];
    for (const [line, c] of counts) {
      for (let k = 0; k < c; k++) removed.push(line);
    }
    return { added, removed };
  }

  const n = midA.length;
  const m = midB.length;
  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = midA[i] === midB[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const added: string[] = [];
  const removed: string[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (midA[i] === midB[j]) {
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      removed.push(midA[i]);
      i++;
    } else {
      added.push(midB[j]);
      j++;
    }
  }
  while (i < n) removed.push(midA[i++]);
  while (j < m) added.push(midB[j++]);
  return { added, removed };
}

export async function comparePdfs(a: ArrayBuffer, b: ArrayBuffer): Promise<CompareResult> {
  const [linesA, linesB] = await Promise.all([extractPageLines(a), extractPageLines(b)]);
  const totalLines =
    linesA.reduce((n, l) => n + l.length, 0) + linesB.reduce((n, l) => n + l.length, 0);
  if (totalLines === 0) {
    throw new Error("Tidak ada lapisan teks untuk dibandingkan - PDF ini mungkin hasil pindaian.");
  }
  const pagesA = linesA.length;
  const pagesB = linesB.length;
  const pages: PageComparison[] = [];
  const total = Math.max(pagesA, pagesB);
  let changedPages = 0;
  for (let i = 0; i < total; i++) {
    const la = i < pagesA ? linesA[i].map(normalize) : null;
    const lb = i < pagesB ? linesB[i].map(normalize) : null;
    if (la === null) {
      pages.push({ page: i + 1, status: "added", added: lb ?? [], removed: [] });
      changedPages++;
    } else if (lb === null) {
      pages.push({ page: i + 1, status: "removed", added: [], removed: la });
      changedPages++;
    } else {
      const { added, removed } = diffLines(la, lb);
      const changed = added.length > 0 || removed.length > 0;
      if (changed) changedPages++;
      pages.push({ page: i + 1, status: changed ? "changed" : "same", added, removed });
    }
  }
  return { pagesA, pagesB, identical: changedPages === 0, changedPages, pages };
}

export function buildCompareReport(fileA: string, fileB: string, result: CompareResult): string {
  const lines: string[] = [];
  lines.push("Laporan Perbandingan PDF");
  lines.push(`PDF pertama : ${fileA}`);
  lines.push(`PDF kedua   : ${fileB}`);
  lines.push(`Halaman     : ${result.pagesA} vs ${result.pagesB}`);
  lines.push(
    result.identical ? "Hasil       : Identik secara teks" : `Hasil       : ${result.changedPages} halaman berbeda`
  );
  lines.push("");
  for (const p of result.pages) {
    if (p.status === "same") continue;
    const label =
      p.status === "changed"
        ? "BERUBAH"
        : p.status === "added"
          ? "HANYA DI PDF KEDUA"
          : "HANYA DI PDF PERTAMA";
    lines.push(`--- Halaman ${p.page} (${label}) ---`);
    for (const r of p.removed) lines.push(`- ${r}`);
    for (const a of p.added) lines.push(`+ ${a}`);
    lines.push("");
  }
  return lines.join("\n");
}
