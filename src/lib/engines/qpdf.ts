import { createQpdf, QpdfError, type Qpdf } from "@mssio/qpdf-wasm";

let instance: Promise<Qpdf> | null = null;

function getQpdf(): Promise<Qpdf> {
  return (instance ??= createQpdf().catch((err) => {
    instance = null;
    throw err;
  }));
}

export type QpdfCheckResult = { ok: boolean; detail: string };

/** Runs `qpdf --check` on a copy of the bytes (inputs are transferred to its worker). */
export async function qpdfCheck(bytes: ArrayBuffer): Promise<QpdfCheckResult> {
  const qpdf = await getQpdf();
  const res = await qpdf.run(["--check", "in.pdf"], { files: { "in.pdf": new Uint8Array(bytes.slice(0)) } });
  if (res.exitCode === 0) {
    return { ok: true, detail: "Bersih · qpdf tidak menemukan kesalahan sintaks atau encoding stream" };
  }
  if (res.exitCode === 3) {
    const warn = res.stderr
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("WARNING:"))
      .join("; ")
      .slice(0, 180);
    return { ok: true, detail: `Selesai dengan peringatan${warn ? `: ${warn}` : ""}` };
  }
  const lines = res.stderr
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("WARNING:"));
  const raw = lines[lines.length - 1] || res.stderr.trim().split("\n").pop() || `qpdf keluar dengan kode ${res.exitCode}`;
  const detail = raw.replace(/^qpdf:\s*in\.pdf:\s*/i, "").slice(0, 180);
  return { ok: false, detail: `qpdf: ${detail}` };
}

/** Decrypts with qpdf; throws QpdfError (code INVALID_PASSWORD) when the password is wrong. */
export async function qpdfDecrypt(bytes: ArrayBuffer, password: string): Promise<Uint8Array> {
  const qpdf = await getQpdf();
  const res = await qpdf.decrypt(new Uint8Array(bytes.slice(0)), { password });
  return res.output;
}

/** Lossless qpdf recompression (recompress-flate, object streams, level 9). */
export async function qpdfCompress(bytes: ArrayBuffer): Promise<Uint8Array> {
  const qpdf = await getQpdf();
  const res = await qpdf.compress(new Uint8Array(bytes.slice(0)), { level: 9 });
  return res.output;
}

export { QpdfError };
