import { PDFName, PDFNumber, PDFRawStream } from "@cantoo/pdf-lib";
import encodeJpeg, { init as initJpegEncoder } from "@jsquash/jpeg/encode";
import jpegWasmUrl from "@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm?url";
import resize from "@jsquash/resize";
import { loadPdf } from "../pdf";

let encoderReady: Promise<void> | null = null;

function ensureEncoder(): Promise<void> {
  return (encoderReady ??= (async () => {
    const res = await fetch(jpegWasmUrl);
    if (!res.ok) throw new Error(`mozjpeg wasm: HTTP ${res.status}`);
    const module = await WebAssembly.compile(await res.arrayBuffer());
    await initJpegEncoder(module);
  })().catch((err) => {
    encoderReady = null;
    throw err;
  }));
}

const NAME = (s: string) => PDFName.of(s);

function nameOf(v: unknown): string | null {
  return v instanceof PDFName ? v.decodeText() : null;
}

/** Only plain 8-bit DeviceRGB / DeviceGray JPEGs without masks or decode arrays are re-encoded. */
function eligible(stream: PDFRawStream): boolean {
  const d = stream.dict;
  if (nameOf(d.get(NAME("Filter"))) !== "DCTDecode") return false;
  const cs = nameOf(d.get(NAME("ColorSpace")));
  if (cs !== "DeviceRGB" && cs !== "DeviceGray") return false;
  if (d.get(NAME("SMask")) || d.get(NAME("Mask")) || d.get(NAME("Decode")) || d.get(NAME("DecodeParms"))) return false;
  const bpc = d.get(NAME("BitsPerComponent"));
  if (!(bpc instanceof PDFNumber) || bpc.asNumber() !== 8) return false;
  if (stream.getContentsSize() < 8192) return false;
  return true;
}

async function reencodeJpeg(
  raw: Uint8Array,
  quality: number,
  maxDim: number
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const bitmap = await createImageBitmap(new Blob([raw as BlobPart], { type: "image/jpeg" }));
  try {
    const srcW = bitmap.width;
    const srcH = bitmap.height;
    let w = srcW;
    let h = srcH;
    if (maxDim > 0 && Math.max(w, h) > maxDim) {
      const scale = maxDim / Math.max(w, h);
      w = Math.max(1, Math.round(w * scale));
      h = Math.max(1, Math.round(h * scale));
    }
    const canvas = document.createElement("canvas");
    canvas.width = srcW;
    canvas.height = srcH;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0, srcW, srcH);
    let data = ctx.getImageData(0, 0, srcW, srcH);
    if (w !== srcW || h !== srcH) {
      // Lanczos downscale (WASM) keeps more detail than canvas scaling.
      try {
        data = await resize(data, { width: w, height: h, method: "lanczos3" });
      } catch {
        const scaled = document.createElement("canvas");
        scaled.width = w;
        scaled.height = h;
        const sctx = scaled.getContext("2d")!;
        sctx.imageSmoothingEnabled = true;
        sctx.imageSmoothingQuality = "high";
        sctx.drawImage(canvas, 0, 0, w, h);
        data = sctx.getImageData(0, 0, w, h);
      }
    }
    const buf = await encodeJpeg(data, { quality });
    return { bytes: new Uint8Array(buf), width: w, height: h };
  } finally {
    bitmap.close();
  }
}

export type ImageOptimizeStats = { images: number; replaced: number; savedBytes: number };

/**
 * Re-encodes embedded JPEG image XObjects with MozJPEG (WASM) so the PDF gets
 * smaller while its text layer, vectors and page structure stay untouched.
 */
export async function optimizePdfImages(
  bytes: ArrayBuffer,
  quality: number,
  maxDim = 2200
): Promise<{ bytes: Uint8Array; stats: ImageOptimizeStats; changed: boolean }> {
  await ensureEncoder();
  const doc = await loadPdf(bytes);
  const stats: ImageOptimizeStats = { images: 0, replaced: 0, savedBytes: 0 };
  let changed = false;

  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    if (nameOf(obj.dict.get(NAME("Subtype"))) !== "Image") continue;
    stats.images++;
    if (!eligible(obj)) continue;
    const raw = obj.getContents();
    try {
      const res = await reencodeJpeg(raw, quality, maxDim);
      if (res.bytes.byteLength > 0 && res.bytes.byteLength < raw.byteLength * 0.97) {
        obj.dict.set(NAME("Width"), PDFNumber.of(res.width));
        obj.dict.set(NAME("Height"), PDFNumber.of(res.height));
        obj.dict.set(NAME("Filter"), NAME("DCTDecode"));
        obj.dict.set(NAME("ColorSpace"), NAME("DeviceRGB"));
        obj.dict.set(NAME("BitsPerComponent"), PDFNumber.of(8));
        obj.dict.delete(NAME("DecodeParms"));
        obj.dict.delete(NAME("Decode"));
        obj.updateContents(res.bytes);
        stats.replaced++;
        stats.savedBytes += raw.byteLength - res.bytes.byteLength;
        changed = true;
      }
    } catch {
      /* unusual JPEG: leave the image untouched */
    }
  }
  if (!changed) return { bytes: new Uint8Array(bytes), stats, changed };
  return { bytes: await doc.save({ useObjectStreams: true }), stats, changed };
}
