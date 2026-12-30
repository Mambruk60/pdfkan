import { createWorker, type Worker } from "tesseract.js";

/**
 * OCR runs entirely on the device. The engine, its wasm core and the
 * language model are served from /tesseract (vendored, never a CDN).
 */
let workerPromise: Promise<Worker> | null = null;

function getWorker(): Promise<Worker> {
  const base = import.meta.env.BASE_URL;
  return (workerPromise ??= createWorker("eng", 1, {
    workerPath: `${base}tesseract/worker.min.js`,
    corePath: `${base}tesseract/core`,
    langPath: `${base}tesseract/lang`,
    cacheMethod: "none",
    gzip: true,
  }));
}

export async function ocrCanvas(canvas: HTMLCanvasElement): Promise<string> {
  const worker = await getWorker();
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
export async function ocrCanvasWords(canvas: HTMLCanvasElement): Promise<OcrWordsResult> {
  const worker = await getWorker();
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
