/**
 * Document edge detection and crop for scanned photos.
 *
 * Finds the bounding box of a document (paper) photographed against a
 * contrasting background by thresholding edge strength, then crops the
 * original image to that box. Best-effort: when no clear document is found
 * (edge-to-edge scans, low contrast), the source is returned unchanged.
 */

type Box = { x: number; y: number; w: number; h: number };

/** Downscale an image into an analysis canvas no larger than `maxDim` on its long edge. */
function analysisCanvas(source: HTMLCanvasElement, maxDim = 600): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(source.width, source.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(source.width * scale));
  c.height = Math.max(1, Math.round(source.height * scale));
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

/** Grayscale luminance array from a canvas. */
function grayOf(canvas: HTMLCanvasElement): Uint8ClampedArray {
  const { width: w, height: h } = canvas;
  const data = canvas.getContext("2d")!.getImageData(0, 0, w, h).data;
  const gray = new Uint8ClampedArray(w * h);
  for (let p = 0, i = 0; p < gray.length; p++, i += 4) {
    gray[p] = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
  }
  return gray;
}

/**
 * Bounding box of pixels whose local edge strength exceeds `threshold`.
 * Uses a simple 4-neighbour absolute difference, which is cheap and good
 * enough to locate the paper boundary in a phone photo.
 */
function edgeBox(gray: Uint8ClampedArray, w: number, h: number, threshold = 26): Box | null {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  let count = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const g = gray[i];
      const dx = Math.abs(g - gray[i + 1]) + Math.abs(g - gray[i - 1]);
      const dy = Math.abs(g - gray[i + w]) + Math.abs(g - gray[i - w]);
      if (dx + dy >= threshold) {
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0 || maxY < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/**
 * Crops `source` to the detected document region. Returns the original
 * canvas when no document boundary can be reliably located.
 */
export function cropDocumentCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  if (w < 40 || h < 40) return source;

  const small = analysisCanvas(source);
  const sw = small.width;
  const sh = small.height;
  const gray = grayOf(small);
  const box = edgeBox(gray, sw, sh);
  if (!box) return source;

  const areaRatio = (box.w * box.h) / (sw * sh);
  // A document should occupy most of the frame but not all of it. Edge-to-edge
  // scans (>96%) and tiny specks (<12%) are not cropped.
  if (areaRatio < 0.12 || areaRatio > 0.96) return source;
  if (box.w < sw * 0.2 || box.h < sh * 0.2) return source;

  // Scale the analysis box back to the original resolution with a small pad.
  const sx = w / sw;
  const sy = h / sh;
  const padX = box.w * 0.01;
  const padY = box.h * 0.01;
  let x0 = Math.max(0, Math.floor(box.x * sx - padX));
  let y0 = Math.max(0, Math.floor(box.y * sy - padY));
  let x1 = Math.min(w, Math.ceil((box.x + box.w) * sx + padX));
  let y1 = Math.min(h, Math.ceil((box.y + box.h) * sy + padY));
  const cw = x1 - x0;
  const ch = y1 - y0;
  if (cw < 40 || ch < 40) return source;

  const out = document.createElement("canvas");
  out.width = cw;
  out.height = ch;
  const ctx = out.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, x0, y0, cw, ch, 0, 0, cw, ch);
  return out;
}