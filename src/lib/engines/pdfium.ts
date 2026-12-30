import { PDFiumLibrary, type PDFiumDocument } from "@hyzyla/pdfium";
import wasmUrl from "@hyzyla/pdfium/pdfium.wasm?url";

let libraryPromise: Promise<PDFiumLibrary> | null = null;

function getLibrary(): Promise<PDFiumLibrary> {
  return (libraryPromise ??= PDFiumLibrary.init({ wasmUrl }).catch((err) => {
    libraryPromise = null;
    throw err;
  }));
}

/** Extracts the text layer with PDFium (the second engine, used as fallback). */
export async function pdfiumExtractText(bytes: ArrayBuffer, pageNumbers?: number[]): Promise<string> {
  const library = await getLibrary();
  let doc: PDFiumDocument | null = null;
  try {
    doc = await library.loadDocument(new Uint8Array(bytes.slice(0)));
    const total = doc.getPageCount();
    const pages = pageNumbers ?? Array.from({ length: total }, (_, i) => i + 1);
    const chunks: string[] = [];
    for (const n of pages) {
      const page = doc.getPage(n - 1);
      const line = page.getText().replace(/\s+/g, " ").trim();
      chunks.push(line ? `--- page ${n} ---\n${line}` : `--- page ${n} ---`);
      page.close();
    }
    return chunks.join("\n\n");
  } finally {
    try {
      doc?.destroy();
    } catch {
      /* already destroyed */
    }
  }
}

/** Renders one page with PDFium into a canvas (fallback renderer when pdf.js fails). */
export async function pdfiumRenderPage(bytes: ArrayBuffer, pageNumber: number, scale = 1.4): Promise<HTMLCanvasElement> {
  const library = await getLibrary();
  let doc: PDFiumDocument | null = null;
  try {
    doc = await library.loadDocument(new Uint8Array(bytes.slice(0)));
    const page = doc.getPage(pageNumber - 1);
    const rendered = await page.render({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = rendered.width;
    canvas.height = rendered.height;
    const ctx = canvas.getContext("2d")!;
    ctx.putImageData(
      new ImageData(new Uint8ClampedArray(rendered.data), rendered.width, rendered.height),
      0,
      0
    );
    page.close();
    return canvas;
  } finally {
    try {
      doc?.destroy();
    } catch {
      /* already destroyed */
    }
  }
}
