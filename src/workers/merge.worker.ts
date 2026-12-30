import { PDFDocument, degrees } from "@cantoo/pdf-lib";

type MergeRequest = { parts: Array<{ bytes: ArrayBuffer; rotate: number }> };

const scope = self as unknown as {
  postMessage(message: unknown): void;
  addEventListener(type: "message", listener: (event: MessageEvent<MergeRequest>) => void): void;
};

// Merge runs off the main thread so large documents never freeze the UI.
scope.addEventListener("message", async (event) => {
  try {
    const out = await PDFDocument.create();
    for (const part of event.data.parts) {
      const doc = await PDFDocument.load(part.bytes, { ignoreEncryption: true });
      const pages = await out.copyPages(doc, doc.getPageIndices());
      pages.forEach((p) => {
        if (part.rotate) p.setRotation(degrees((p.getRotation().angle + part.rotate) % 360));
        out.addPage(p);
      });
    }
    const bytes = await out.save();
    scope.postMessage({ ok: true, bytes });
  } catch (err) {
    scope.postMessage({ ok: false, error: err instanceof Error ? err.message : "Gagal menggabungkan" });
  }
});
