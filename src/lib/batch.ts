import { extractText, rasterizePdf } from "./pdf";
import { baseName } from "./utils";

export type BatchOp = "teks" | "kompres" | "gelap";

export const BATCH_OPS: Array<{ value: BatchOp; label: string; sub: string }> = [
  { value: "teks", label: "Ekstrak teks", sub: ".txt" },
  { value: "kompres", label: "Kompres PDF", sub: "Standar" },
  { value: "gelap", label: "Mode gelap", sub: "PDF gelap" },
];

export type BatchFile = { name: string; bytes: ArrayBuffer };
export type BatchOutput = { name: string; mime: string; bytes: Uint8Array };

/** Runs one batch operation on a single PDF, locally. */
export async function runBatchOp(file: BatchFile, op: BatchOp): Promise<BatchOutput> {
  const base = baseName(file.name) || "berkas";
  if (op === "teks") {
    const text = await extractText(file.bytes);
    if (!text.replace(/--- page \d+ ---/g, "").trim()) {
      throw new Error("Tidak ada lapisan teks - PDF mungkin hasil pindaian");
    }
    return { name: `${base}-teks.txt`, mime: "text/plain", bytes: new TextEncoder().encode(text) };
  }
  if (op === "kompres") {
    const out = await rasterizePdf(file.bytes, 1.5, 0.8);
    const best = out.byteLength < file.bytes.byteLength ? out : new Uint8Array(file.bytes);
    return { name: `${base}-kompres.pdf`, mime: "application/pdf", bytes: best };
  }
  const bytes = await rasterizePdf(file.bytes, 1.5, 0.85, "invert(1) hue-rotate(180deg)");
  return { name: `${base}-gelap.pdf`, mime: "application/pdf", bytes };
}

/** Adds a numeric suffix when two outputs would get the same file name. */
export function uniqueName(name: string, taken: Set<string>): string {
  if (!taken.has(name)) {
    taken.add(name);
    return name;
  }
  const m = name.match(/^(.*?)(\.[a-z0-9]+)?$/i);
  const stem = m?.[1] ?? name;
  const ext = m?.[2] ?? "";
  let n = 2;
  while (taken.has(`${stem}-${n}${ext}`)) n++;
  const unique = `${stem}-${n}${ext}`;
  taken.add(unique);
  return unique;
}
