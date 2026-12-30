import { loadPdf, type ToolOutput } from "./pdf";
import { formatBytes } from "./utils";

export type JobInput = { name: string; bytes: ArrayBuffer };
export type JobContext = { onProgress?: (message: string) => void };
export type JobCheck = { label: string; ok: boolean; detail: string };
export type JobOutput = ToolOutput;

/**
 * One registered operation in the Processing Registry. Every job runs the
 * same pipeline: validate input -> run -> verify output.
 */
export type Operation = {
  id: string;
  title: string;
  category: "EDIT" | "CONVERT" | "OPTIMIZE" | "SECURE";
  input: "pdf";
  run: (input: JobInput, ctx: JobContext) => Promise<JobOutput>;
};

function startsWith(bytes: Uint8Array, sig: number[]): boolean {
  return sig.every((b, i) => bytes[i] === b);
}

/** Verifies that a produced output is what it claims to be. Returns named checks. */
export async function verifyOutput(output: JobOutput): Promise<JobCheck[]> {
  const bytes = output.bytes;
  const size = bytes?.byteLength ?? 0;
  if (size === 0) return [{ label: "Hasil", ok: false, detail: "Berkas hasil kosong" }];

  if (output.mime === "application/pdf") {
    const head = new TextDecoder("latin1").decode(bytes.slice(0, 5));
    if (!head.startsWith("%PDF")) {
      return [{ label: "Struktur PDF", ok: false, detail: "Header PDF tidak ditemukan di hasil" }];
    }
    try {
      const doc = await loadPdf(bytes.slice().buffer as ArrayBuffer);
      const pages = doc.getPageCount();
      if (pages < 1) return [{ label: "Struktur PDF", ok: false, detail: "PDF hasil tidak punya halaman" }];
      return [{ label: "Struktur PDF", ok: true, detail: `${pages} halaman · ${formatBytes(size)}` }];
    } catch {
      return [{ label: "Struktur PDF", ok: false, detail: "PDF hasil tidak bisa dibaca ulang" }];
    }
  }
  if (output.mime.startsWith("text/")) {
    const text = new TextDecoder().decode(bytes);
    return text.trim().length > 0
      ? [{ label: "Isi teks", ok: true, detail: formatBytes(size) }]
      : [{ label: "Isi teks", ok: false, detail: "Hasil teks kosong" }];
  }
  if (output.mime === "application/zip" || output.mime.includes("openxmlformats")) {
    const ok = startsWith(bytes, [0x50, 0x4b]);
    return [{ label: "Arsip", ok, detail: ok ? formatBytes(size) : "Berkas arsip tidak valid" }];
  }
  if (output.mime === "image/png") {
    const ok = startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]);
    return [{ label: "Gambar PNG", ok, detail: ok ? formatBytes(size) : "Berkas PNG tidak valid" }];
  }
  if (output.mime === "image/jpeg") {
    const ok = startsWith(bytes, [0xff, 0xd8, 0xff]);
    return [{ label: "Gambar JPEG", ok, detail: ok ? formatBytes(size) : "Berkas JPEG tidak valid" }];
  }
  return [{ label: "Hasil", ok: true, detail: formatBytes(size) }];
}

/** validate -> process -> verify. Throws named errors; progress messages pass through. */
export async function runJob(
  op: Operation,
  input: JobInput,
  ctx: JobContext = {}
): Promise<{ output: JobOutput; checks: JobCheck[] }> {
  if (!input.bytes || input.bytes.byteLength === 0) throw new Error(`${input.name} kosong`);
  const head = new TextDecoder("latin1").decode(new Uint8Array(input.bytes.slice(0, 5)));
  if (!head.startsWith("%PDF")) throw new Error(`${input.name} bukan PDF yang valid`);
  ctx.onProgress?.(`Memproses ${input.name}...`);
  const output = await op.run(input, ctx);
  const checks = await verifyOutput(output);
  const failed = checks.find((c) => !c.ok);
  if (failed) throw new Error(`Hasil tidak lolos verifikasi: ${failed.detail}`);
  return { output, checks };
}
