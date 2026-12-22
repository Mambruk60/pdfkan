import { PDFDocument } from "pdf-lib";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export type ToolOutput = { name: string; mime: string; bytes: Uint8Array };

/** pdf-lib loader shared by every tool; encrypted files open read-only. */
export async function loadPdf(bytes: ArrayBuffer): Promise<PDFDocument> {
  return PDFDocument.load(bytes, { ignoreEncryption: true });
}

/**
 * pdf.js takes ownership of the buffer it is given, so every call
 * gets a copy and the caller's bytes stay usable afterwards.
 */
function copy(bytes: ArrayBuffer): Uint8Array {
  return new Uint8Array(bytes.slice(0));
}

export async function renderPage(
  bytes: ArrayBuffer,
  pageNumber: number,
  scale = 1.4
): Promise<HTMLCanvasElement> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  try {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d")!;
    await page.render({ canvasContext: ctx, viewport }).promise;
    return canvas;
  } finally {
    await doc.destroy();
  }
}

export async function renderPages(
  bytes: ArrayBuffer,
  pageNumbers: number[],
  scale = 0.6
): Promise<HTMLCanvasElement[]> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  try {
    const out: HTMLCanvasElement[] = [];
    for (const n of pageNumbers) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d")!;
      await page.render({ canvasContext: ctx, viewport }).promise;
      out.push(canvas);
    }
    return out;
  } finally {
    await doc.destroy();
  }
}

export async function extractText(bytes: ArrayBuffer): Promise<string> {
  const doc = await pdfjs.getDocument({ data: copy(bytes) }).promise;
  try {
    const chunks: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const line = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      chunks.push(line ? `--- page ${i} ---\n${line}` : `--- page ${i} ---`);
    }
    return chunks.join("\n\n");
  } finally {
    await doc.destroy();
  }
}
