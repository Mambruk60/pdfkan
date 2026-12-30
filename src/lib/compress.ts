import { PDFDocument } from "@cantoo/pdf-lib";
import { loadPdf, pageDisplaySize, renderPages } from "./pdf";
import { optimizePdfImages } from "./engines/imageOptimize";

export type TargetCompressResult = {
  bytes: Uint8Array;
  reached: boolean;
  /** "asli" | "rebuild" | "<dpi> DPI, kualitas <n>%" */
  attempt: string;
};

type Step = { dpi: number; quality: number };

/** Highest quality first; every step lowers resolution and JPEG quality. */
const STEPS: Step[] = [
  { dpi: 150, quality: 0.82 },
  { dpi: 130, quality: 0.74 },
  { dpi: 110, quality: 0.66 },
  { dpi: 95, quality: 0.6 },
  { dpi: 80, quality: 0.55 },
  { dpi: 68, quality: 0.5 },
  { dpi: 56, quality: 0.44 },
  { dpi: 46, quality: 0.38 },
  { dpi: 38, quality: 0.32 },
];

const BASE_DPI = 150;

/**
 * Compresses a PDF so the result fits under targetBytes while keeping the
 * best quality that still fits: lossless when already small enough, otherwise
 * adaptive rasterization over a fixed quality ladder.
 */
export async function compressToTarget(
  bytes: ArrayBuffer,
  targetBytes: number,
  onProgress?: (message: string) => void
): Promise<TargetCompressResult> {
  const original = new Uint8Array(bytes);
  if (original.byteLength <= targetBytes) {
    return { bytes: original, reached: true, attempt: "asli" };
  }

  let best: Uint8Array = original;

  // 1. Lossless pass: rebuild the file structure.
  onProgress?.("Membangun ulang struktur berkas...");
  try {
    const doc = await loadPdf(bytes);
    const rebuilt = await doc.save({ useObjectStreams: true });
    if (rebuilt.byteLength < best.byteLength) best = rebuilt;
    if (rebuilt.byteLength <= targetBytes) {
      return { bytes: rebuilt, reached: true, attempt: "rebuild" };
    }
  } catch {
    /* unreadable by pdf-lib: continue with rasterization through pdf.js */
  }

  // 1b. Keep the text layer: recompress embedded JPEG images (MozJPEG + Lanczos downscale)
  // before rasterizing whole pages.
  const imageSteps: Array<{ quality: number; maxDim: number }> = [
    { quality: 82, maxDim: 2200 },
    { quality: 74, maxDim: 2000 },
    { quality: 66, maxDim: 1700 },
    { quality: 58, maxDim: 1400 },
    { quality: 52, maxDim: 1150 },
  ];
  for (const step of imageSteps) {
    onProgress?.(`Mengoptimalkan gambar (kualitas ${step.quality}%, maks ${step.maxDim} px)...`);
    try {
      const res = await optimizePdfImages(bytes, step.quality, step.maxDim);
      if (!res.changed || res.stats.replaced === 0) break;
      if (res.bytes.byteLength < best.byteLength) best = res.bytes;
      if (res.bytes.byteLength <= targetBytes) {
        return {
          bytes: res.bytes,
          reached: true,
          attempt: `gambar dioptimalkan (kualitas ${step.quality}%, maks ${step.maxDim} px)`,
        };
      }
    } catch {
      break;
    }
  }

  // 2. Render every page once at the highest DPI, then downscale per attempt.
  const src = await loadPdf(bytes);
  const count = src.getPageCount();
  onProgress?.("Merender halaman...");
  const baseCanvases = await renderPages(
    bytes,
    Array.from({ length: count }, (_, i) => i + 1),
    BASE_DPI / 72
  );

  for (const step of STEPS) {
    const label = `${step.dpi} DPI, kualitas ${Math.round(step.quality * 100)}%`;
    onProgress?.(`Mencoba ${label}...`);
    const out = await PDFDocument.create();
    const ratio = step.dpi / BASE_DPI;
    for (let i = 0; i < count; i++) {
      const base = baseCanvases[i];
      let target = base;
      if (ratio < 0.999) {
        const w = Math.max(1, Math.round(base.width * ratio));
        const h = Math.max(1, Math.round(base.height * ratio));
        const scaled = document.createElement("canvas");
        scaled.width = w;
        scaled.height = h;
        const ctx = scaled.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(base, 0, 0, w, h);
        target = scaled;
      }
      const blob = await new Promise<Blob>((res) => target.toBlob((b) => res(b!), "image/jpeg", step.quality));
      const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
      const { width, height } = pageDisplaySize(src.getPage(i));
      const page = out.addPage([width, height]);
      page.drawImage(img, { x: 0, y: 0, width, height });
    }
    const result = await out.save();
    if (result.byteLength < best.byteLength) best = result;
    if (result.byteLength <= targetBytes) {
      return { bytes: result, reached: true, attempt: label };
    }
  }

  return { bytes: best, reached: false, attempt: "kualitas terendah" };
}
