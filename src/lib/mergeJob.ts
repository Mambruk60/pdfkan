import { PDFDocument, degrees } from "@cantoo/pdf-lib";

export type MergePart = { bytes: ArrayBuffer; rotate: number };

async function mergeLocally(parts: MergePart[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const part of parts) {
    const doc = await PDFDocument.load(part.bytes, { ignoreEncryption: true });
    const pages = await out.copyPages(doc, doc.getPageIndices());
    pages.forEach((p) => {
      if (part.rotate) p.setRotation(degrees((p.getRotation().angle + part.rotate) % 360));
      out.addPage(p);
    });
  }
  return out.save();
}

function announce(engine: "worker" | "main") {
  window.dispatchEvent(new CustomEvent("pdfkan:merge-engine", { detail: { engine } }));
}

/**
 * Merges PDFs in a Web Worker so the UI stays responsive, with a
 * main-thread fallback when Workers are unavailable or fail to start.
 */
export async function mergePdfsInWorker(parts: MergePart[]): Promise<Uint8Array> {
  if (typeof Worker === "undefined") {
    const bytes = await mergeLocally(parts);
    announce("main");
    return bytes;
  }
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("../workers/merge.worker.ts", import.meta.url), { type: "module" });
    } catch {
      mergeLocally(parts).then(
        (bytes) => {
          announce("main");
          resolve(bytes);
        },
        reject
      );
      return;
    }
    let settled = false;
    const fallback = () => {
      if (settled) return;
      settled = true;
      worker.terminate();
      mergeLocally(parts).then(
        (bytes) => {
          announce("main");
          resolve(bytes);
        },
        reject
      );
    };
    worker.onmessage = (e: MessageEvent<{ ok: boolean; bytes?: Uint8Array; error?: string }>) => {
      if (settled) return;
      settled = true;
      worker.terminate();
      if (e.data.ok && e.data.bytes) {
        announce("worker");
        resolve(new Uint8Array(e.data.bytes));
      } else {
        reject(new Error(e.data.error || "Gagal menggabungkan"));
      }
    };
    worker.onerror = () => fallback();
    worker.onmessageerror = () => fallback();
    try {
      // Structured clone copies the buffers, so the tool's own copies stay usable.
      worker.postMessage({ parts: parts.map((p) => ({ rotate: p.rotate, bytes: p.bytes })) });
    } catch {
      fallback();
    }
  });
}
