import { createWorker, type Worker } from "tesseract.js";

export type OcrLang = "eng" | "ind" | "eng+ind";

/**
 * OCR runs entirely on the device. The engine, its wasm core and the
 * language models are served from /tesseract (vendored, never a CDN).
 */
const workers = new Map<OcrLang, Promise<Worker>>();

function getWorker(lang: OcrLang = "eng"): Promise<Worker> {
  // Resolve to an absolute directory URL: tesseract's worker resolves core/lang
  // paths inside its own worker scope, so relative paths would double up under
  // subpath deployments (e.g. GitHub Pages /pdfkan/app/).
  const base = new URL(import.meta.env.BASE_URL, window.location.href).href;
  let worker = workers.get(lang);
  if (!worker) {
    worker = createWorker(lang, 1, {
      workerPath: `${base}tesseract/worker.min.js`,
      corePath: `${base}tesseract/core`,
      langPath: `${base}tesseract/lang`,
      cacheMethod: "none",
      gzip: true,
    });
    workers.set(lang, worker);
  }
  return worker;
}

export async function ocrCanvas(canvas: HTMLCanvasElement, lang: OcrLang = "eng"): Promise<string> {
  const worker = await getWorker(lang);
  const { data } = await worker.recognize(canvas);
  return data.text;
}

export type OcrWord = {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  confidence: number;
};

export type OcrWordsResult = { text: string; words: OcrWord[] };

/** Recognizes a canvas and also returns every word with its pixel bounding box. */
export async function ocrCanvasWords(canvas: HTMLCanvasElement, lang: OcrLang = "eng"): Promise<OcrWordsResult> {
  const worker = await getWorker(lang);
  const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });
  const words: OcrWord[] = [];
  for (const block of data.blocks ?? []) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        for (const word of line.words ?? []) {
          if (word.text.trim() && word.confidence >= 25) {
            words.push({
              text: word.text,
              x0: word.bbox.x0,
              y0: word.bbox.y0,
              x1: word.bbox.x1,
              y1: word.bbox.y1,
              confidence: word.confidence,
            });
          }
        }
      }
    }
  }
  return { text: data.text, words };
}
