import { extractText, rasterizePdf } from "./pdf";
import { runJob, type JobOutput, type Operation } from "./jobs";
import { baseName } from "./utils";

export type BatchOp = "teks" | "kompres" | "gelap";
export type BatchOutput = JobOutput;

export const BATCH_OPS: Array<{ value: BatchOp; label: string; sub: string }> = [
  { value: "teks", label: "Ekstrak teks", sub: ".txt" },
  { value: "kompres", label: "Kompres PDF", sub: "Standar" },
  { value: "gelap", label: "Mode gelap", sub: "PDF gelap" },
];

/** Batch operations registered in the processing registry. */
export const BATCH_OPERATIONS: Record<BatchOp, Operation> = {
  teks: {
    id: "batch-teks",
    title: "Ekstrak teks",
    category: "CONVERT",
    input: "pdf",
    run: async (input) => {
      const text = await extractText(input.bytes);
      if (!text.replace(/--- page \d+ ---/g, "").trim()) {
        throw new Error("Tidak ada lapisan teks - PDF mungkin hasil pindaian");
      }
      return {
        name: `${baseName(input.name) || "berkas"}-teks.txt`,
        mime: "text/plain",
        bytes: new TextEncoder().encode(text),
      };
    },
  },
  kompres: {
    id: "batch-kompres",
    title: "Kompres PDF",
    category: "OPTIMIZE",
    input: "pdf",
    run: async (input) => {
      const out = await rasterizePdf(input.bytes, 1.5, 0.8);
      const best = out.byteLength < input.bytes.byteLength ? out : new Uint8Array(input.bytes);
      return { name: `${baseName(input.name) || "berkas"}-kompres.pdf`, mime: "application/pdf", bytes: best };
    },
  },
  gelap: {
    id: "batch-gelap",
    title: "Mode gelap",
    category: "OPTIMIZE",
    input: "pdf",
    run: async (input) => {
      const bytes = await rasterizePdf(input.bytes, 1.5, 0.85, "invert(1) hue-rotate(180deg)");
      return { name: `${baseName(input.name) || "berkas"}-gelap.pdf`, mime: "application/pdf", bytes };
    },
  },
};

/** Entry point for one batch file: the shared job pipeline (validate -> run -> verify). */
export async function runBatchOp(file: { name: string; bytes: ArrayBuffer }, op: BatchOp): Promise<JobOutput> {
  const { output } = await runJob(BATCH_OPERATIONS[op], file);
  return output;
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
