/**
 * Scan image processing worker.
 *
 * Runs the CPU-heavy image pipeline off the main thread so the UI stays
 * responsive while scanning many pages:
 *   load image -> crop edges -> correct perspective -> deskew/contrast -> JPEG
 *
 * Each processed page is posted back as it finishes, so the main thread can
 * OCR and assemble the PDF incrementally without blocking.
 */

import { fileToCanvas, canvasToJpeg } from "../lib/image";
import { cropDocumentCanvas, cropToCardCanvas, correctPerspective } from "../lib/scanCrop";
import { cleanScanCanvas } from "../lib/scanClean";

type ScanMode = "document" | "card";

type PageInput = { id: string; bytes: ArrayBuffer; type: string; name: string };

type ProcessOptions = {
  mode: ScanMode;
  crop: boolean;
  perspective: boolean;
  clean: boolean;
};

type PageResult = {
  id: string;
  name: string;
  jpeg: Uint8Array;
  width: number;
  height: number;
  skipped: boolean;
  reason?: string;
};

type WorkerRequest = {
  pages: PageInput[];
  options: ProcessOptions;
};

type WorkerProgress = { type: "progress"; done: number; total: number; pageId: string };
type WorkerResult = { type: "result"; pages: PageResult[] };
type WorkerError = { type: "error"; pageId: string; error: string };

type WorkerMessage = WorkerProgress | WorkerResult | WorkerError;

const scope = self as unknown as {
  postMessage(message: WorkerMessage): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<WorkerRequest>) => void
  ): void;
};

function postProgress(done: number, total: number, pageId: string): void {
  scope.postMessage({ type: "progress", done, total, pageId });
}

async function processPage(input: PageInput, opts: ProcessOptions): Promise<PageResult> {
  let canvas: HTMLCanvasElement;
  try {
    canvas = await fileToCanvas(input.bytes, input.type);
  } catch {
    return { id: input.id, name: input.name, jpeg: new Uint8Array(0), width: 0, height: 0, skipped: true, reason: "Gagal memuat gambar" };
  }

  if (opts.crop) {
    canvas = opts.mode === "card" ? cropToCardCanvas(canvas) : cropDocumentCanvas(canvas);
  }
  if (opts.perspective) {
    canvas = correctPerspective(canvas);
  }
  if (opts.clean) {
    canvas = cleanScanCanvas(canvas);
  }

  let jpeg: Uint8Array;
  try {
    jpeg = await canvasToJpeg(canvas, 0.92);
  } catch {
    return { id: input.id, name: input.name, jpeg: new Uint8Array(0), width: 0, height: 0, skipped: true, reason: "Gagal mengenkode gambar" };
  }

  return { id: input.id, name: input.name, jpeg, width: canvas.width, height: canvas.height, skipped: false };
}

scope.addEventListener("message", async (event) => {
  const { pages, options } = event.data;
  const results: PageResult[] = [];

  for (let i = 0; i < pages.length; i++) {
    const result = await processPage(pages[i], options);
    results.push(result);
    postProgress(i + 1, pages.length, result.id);
  }

  scope.postMessage({ type: "result", pages: results });
});