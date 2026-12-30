/**
 * Lightweight scan cleanup in plain canvas code (no extra engine):
 * grayscale + auto contrast, then deskew by horizontal projection profile.
 * Same pixel dimensions in -> out, so OCR word boxes map 1:1.
 */
export function cleanScanCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  if (w < 8 || h < 8) return source;
  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const wctx = work.getContext("2d")!;
  wctx.drawImage(source, 0, 0);
  const img = wctx.getImageData(0, 0, w, h);
  const d = img.data;

  // 1. grayscale + auto contrast stretch (2% / 98% percentiles)
  const gray = new Uint8ClampedArray(w * h);
  const hist = new Uint32Array(256);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
    gray[p] = g;
    hist[g]++;
  }
  const total = w * h;
  let lo = 0;
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc >= total * 0.005) {
      lo = v;
      break;
    }
  }
  let hi = 255;
  acc = 0;
  for (let v = 255; v >= 0; v--) {
    acc += hist[v];
    if (acc >= total * 0.005) {
      hi = v;
      break;
    }
  }
  // Sparse text pages can collapse the percentile window: only stretch when there is a real range.
  if (hi - lo >= 24) {
    const range = hi - lo;
    for (let p = 0; p < total; p++) {
      const v = Math.max(0, Math.min(255, ((gray[p] - lo) * 255) / range));
      gray[p] = v;
      const i = p * 4;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    wctx.putImageData(img, 0, 0);
  }

  // 2. deskew: pick the angle (-6..6 deg, 0.5 step) that sharpens horizontal text rows
  const step = Math.max(1, Math.ceil(Math.max(w, h) / 600));
  const sw = Math.ceil(w / step);
  const sh = Math.ceil(h / step);
  const dark = new Uint8Array(sw * sh);
  let darkCount = 0;
  const usedRows = new Uint8Array(sh);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const isDark = gray[y * step * w + x * step] < 150;
      dark[y * sw + x] = isDark ? 1 : 0;
      if (isDark) {
        darkCount++;
        usedRows[y] = 1;
      }
    }
  }
  let rowCount = 0;
  for (let i = 0; i < sh; i++) rowCount += usedRows[i];
  // Too little ink or a single line of text: the projection profile is not reliable, skip deskew.
  if (darkCount < 300 || rowCount < 6) return work;

  let bestAngle = 0;
  let bestScore = -1;
  let zeroScore = 0;
  const cx = sw / 2;
  const cy = sh / 2;
  for (let a = -6; a <= 6; a += 0.5) {
    const rad = (a * Math.PI) / 180;
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    const rows = new Float64Array(sh);
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        if (!dark[y * sw + x]) continue;
        const ry = Math.round((x - cx) * s + (y - cy) * c + cy);
        if (ry >= 0 && ry < sh) rows[ry]++;
      }
    }
    let score = 0;
    for (let i = 0; i < sh; i++) score += rows[i] * rows[i];
    if (a === 0) zeroScore = score;
    if (score > bestScore) {
      bestScore = score;
      bestAngle = a;
    }
  }
  // Only rotate when the tilted profile is clearly sharper than the upright one.
  if (Math.abs(bestAngle) < 0.25 || bestScore < zeroScore * 1.03) return work;

  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.translate(w / 2, h / 2);
  ctx.rotate((bestAngle * Math.PI) / 180);
  ctx.drawImage(work, -w / 2, -h / 2);
  return out;
}
