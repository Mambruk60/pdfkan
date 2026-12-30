/**
 * Document and card edge detection + crop for scanned photos.
 *
 * Locates the subject (paper or card) photographed against a contrasting
 * background by thresholding edge strength, then crops the original image to
 * it. Best-effort: when no clear subject is found (edge-to-edge scans, low
 * contrast), the source is returned unchanged.
 */

type Box = { x: number; y: number; w: number; h: number };
type Point = { x: number; y: number };

/** ISO/IEC 7810 ID-1 card (ID cards, credit cards), landscape aspect ratio. */
const CARD_RATIO = 85.6 / 53.98;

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
 * enough to locate the subject boundary in a phone photo.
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
 * Finds the subject bounding box in analysis-canvas coordinates, or null when
 * nothing reliable is detected. A subject should occupy most of the frame but
 * not all of it; edge-to-edge scans and tiny specks are rejected.
 */
function findSubjectBox(source: HTMLCanvasElement): { box: Box; sw: number; sh: number } | null {
  const small = analysisCanvas(source);
  const sw = small.width;
  const sh = small.height;
  const gray = grayOf(small);
  const box = edgeBox(gray, sw, sh);
  if (!box) return null;
  const areaRatio = (box.w * box.h) / (sw * sh);
  if (areaRatio < 0.12 || areaRatio > 0.96) return null;
  if (box.w < sw * 0.2 || box.h < sh * 0.2) return null;
  return { box, sw, sh };
}

/** Crops the original image to a box expressed in analysis-canvas coordinates. */
function cropBox(source: HTMLCanvasElement, box: Box, sw: number, sh: number): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  const sx = w / sw;
  const sy = h / sh;
  const padX = box.w * 0.01;
  const padY = box.h * 0.01;
  const x0 = Math.max(0, Math.floor(box.x * sx - padX));
  const y0 = Math.max(0, Math.floor(box.y * sy - padY));
  const x1 = Math.min(w, Math.ceil((box.x + box.w) * sx + padX));
  const y1 = Math.min(h, Math.ceil((box.y + box.h) * sy + padY));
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

/**
 * Crops `source` to the detected subject's axis-aligned bounding box. Returns
 * the original canvas when no subject boundary can be reliably located.
 */
export function cropDocumentCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  if (source.width < 40 || source.height < 40) return source;
  const found = findSubjectBox(source);
  if (!found) return source;
  return cropBox(source, found.box, found.sw, found.sh);
}

/**
 * Crops `source` to a card-shaped region: the detected subject refit to the
 * ISO/IEC 7810 ID-1 landscape aspect ratio, centered. Used by the scanner's
 * ID-card mode so the output matches a standard card.
 */
export function cropToCardCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  if (source.width < 40 || source.height < 40) return source;
  const found = findSubjectBox(source);
  if (!found) return source;
  const { box, sw, sh } = found;

  // Refit the detected box to the card's landscape aspect ratio, centered.
  let { x, y, w: bw, h: bh } = box;
  const ratio = bw / bh;
  if (ratio > CARD_RATIO) {
    const newW = bh * CARD_RATIO;
    x += (bw - newW) / 2;
    bw = newW;
  } else if (ratio < CARD_RATIO) {
    const newH = bw / CARD_RATIO;
    y += (bh - newH) / 2;
    bh = newH;
  }
  return cropBox(source, { x, y, w: bw, h: bh }, sw, sh);
}

/** The four corners of a subject, ordered TL, TR, BR, BL. */
type Quad = { tl: Point; tr: Point; br: Point; bl: Point };

/**
 * Detects the four corners of the edge region within `box` on the analysis
 * canvas. Uses extreme projections: TL minimises x+y, TR maximises x-y, BR
 * maximises x+y, BL minimises x-y. Returns null when the region is too
 * sparse to locate corners reliably.
 */
function detectCorners(gray: Uint8ClampedArray, w: number, box: Box, threshold = 26): Quad | null {
  const px = box.x;
  const py = box.y;
  const pw = box.w;
  const ph = box.h;
  let bestTL: Point | null = null;
  let bestTR: Point | null = null;
  let bestBR: Point | null = null;
  let bestBL: Point | null = null;
  let minTL = Infinity;
  let maxTR = -Infinity;
  let maxBR = -Infinity;
  let minBL = Infinity;
  let count = 0;
  for (let y = py + 1; y < py + ph - 1; y++) {
    for (let x = px + 1; x < px + pw - 1; x++) {
      const i = y * w + x;
      const g = gray[i];
      const dx = Math.abs(g - gray[i + 1]) + Math.abs(g - gray[i - 1]);
      const dy = Math.abs(g - gray[i + w]) + Math.abs(g - gray[i - w]);
      if (dx + dy < threshold) continue;
      count++;
      const s = x + y;
      const d = x - y;
      if (s < minTL) {
        minTL = s;
        bestTL = { x, y };
      }
      if (d > maxTR) {
        maxTR = d;
        bestTR = { x, y };
      }
      if (s > maxBR) {
        maxBR = s;
        bestBR = { x, y };
      }
      if (d < minBL) {
        minBL = d;
        bestBL = { x, y };
      }
    }
  }
  if (count < 50 || !bestTL || !bestTR || !bestBR || !bestBL) return null;
  return { tl: bestTL, tr: bestTR, br: bestBR, bl: bestBL };
}

/** Inverse bilinear mapping: given a point in [0,1]^2 of the destination
 *  rectangle, find the corresponding (u,v) in the source quad via Newton iteration. */
function invertBilinear(p: Point, q: Quad): Point | null {
  const { tl, tr, br, bl } = q;
  let u = p.x;
  let v = p.y;
  for (let i = 0; i < 10; i++) {
    const fu = (1 - u) * (1 - v) * tl.x + u * (1 - v) * tr.x + u * v * br.x + (1 - u) * v * bl.x;
    const fv = (1 - u) * (1 - v) * tl.y + u * (1 - v) * tr.y + u * v * br.y + (1 - u) * v * bl.y;
    const ex = fu - p.x;
    const ey = fv - p.y;
    if (Math.abs(ex) < 0.001 && Math.abs(ey) < 0.001) break;
    const dux = (1 - v) * (tr.x - tl.x) + v * (br.x - bl.x);
    const duy = (1 - v) * (tr.y - tl.y) + v * (br.y - bl.y);
    const dvx = (1 - u) * (bl.x - tl.x) + u * (br.x - tr.x);
    const dvy = (1 - u) * (bl.y - tl.y) + u * (br.y - tr.y);
    const det = dux * dvy - duy * dvx;
    if (Math.abs(det) < 1e-10) return null;
    const du = (-ex * dvy + ey * dvx) / det;
    const dv = (ex * duy - ey * dux) / det;
    u += du;
    v += dv;
    u = Math.max(0, Math.min(1, u));
    v = Math.max(0, Math.min(1, v));
  }
  return { x: u, y: v };
}

/** Bilinearly samples `gray` at floating point (x, y) on the source canvas. */
function sampleGray(gray: Uint8ClampedArray, w: number, h: number, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const x1 = Math.min(x0 + 1, w - 1);
  const y1 = Math.min(y0 + 1, h - 1);
  const i00 = y0 * w + x0;
  const i01 = y0 * w + x1;
  const i10 = y1 * w + x0;
  const i11 = y1 * w + x1;
  const a = gray[i00];
  const b = gray[i01];
  const c = gray[i10];
  const d = gray[i11];
  return (a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy) | 0;
}

/**
 * Corrects perspective distortion: warps the detected subject quad to a
 * rectangle. Best-effort — returns the source unchanged when corners can't
 * be located or the quad is degenerate.
 */
export function correctPerspective(source: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = source;
  if (w < 60 || h < 60) return source;
  const found = findSubjectBox(source);
  if (!found) return source;
  const { box, sw, sh } = found;
  const gray = grayOf(analysisCanvas(source));
  const quad = detectCorners(gray, sw, box);
  if (!quad) return source;

  // Destination size: preserve the quad's own aspect ratio.
  const quadW = Math.hypot(quad.tr.x - quad.tl.x, quad.tr.y - quad.tl.y);
  const quadH = Math.hypot(quad.bl.x - quad.tl.x, quad.bl.y - quad.tl.y);
  if (quadW < 40 || quadH < 40) return source;
  const dw = Math.max(1, Math.round(quadW));
  const dh = Math.max(1, Math.round(quadH));

  const out = document.createElement("canvas");
  out.width = dw;
  out.height = dh;
  const octx = out.getContext("2d")!;
  const idata = octx.createImageData(dw, dh);
  const data = idata.data;
  for (let dy = 0; dy < dh; dy++) {
    for (let dx = 0; dx < dw; dx++) {
      const uv = invertBilinear({ x: dx / dw, y: dy / dh }, quad);
      if (!uv) {
        const i = (dy * dw + dx) * 4;
        data[i] = data[i + 1] = data[i + 2] = 255;
        data[i + 3] = 255;
        continue;
      }
      const sxp = uv.x * sw;
      const syp = uv.y * sh;
      const v = sampleGray(gray, sw, sh, sxp, syp);
      const i = (dy * dw + dx) * 4;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  octx.putImageData(idata, 0, 0);
  return out;
}