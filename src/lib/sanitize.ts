import { PDFArray, PDFDict, PDFDocument, PDFName } from "@cantoo/pdf-lib";

export type SanitizeOptions = {
  metadata: boolean;
  attachments: boolean;
  scripts: boolean;
  annotations: boolean;
  thumbnails: boolean;
};

export type SanitizeReport = {
  bytes: Uint8Array;
  attachmentsRemoved: number;
  scriptsRemoved: number;
  annotationsRemoved: number;
  fieldsFlattened: number;
  thumbnailsRemoved: number;
};

/**
 * Strips hidden/embedded extras from a PDF: metadata, attachments, scripts and
 * automatic actions, annotations (flattening forms first) and page thumbnails.
 * Page content itself is left untouched.
 */
export async function sanitizePdf(bytes: ArrayBuffer, options: SanitizeOptions): Promise<SanitizeReport> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  let attachmentsRemoved = 0;
  let scriptsRemoved = 0;
  let annotationsRemoved = 0;
  let fieldsFlattened = 0;
  let thumbnailsRemoved = 0;

  const namesDict = () => doc.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);

  if (options.attachments) {
    try {
      const list = doc.getAttachments();
      attachmentsRemoved = list.length;
      for (const att of list) {
        try {
          doc.detach(att.name);
        } catch {
          /* already detached or malformed */
        }
      }
    } catch {
      /* malformed attachment tree: clear the names entry below */
    }
    namesDict()?.delete(PDFName.of("EmbeddedFiles"));
  }

  if (options.scripts) {
    try {
      scriptsRemoved = doc.getDocumentJavaScripts().length;
    } catch {
      /* ignore malformed names tree */
    }
    namesDict()?.delete(PDFName.of("JavaScript"));
    doc.catalog.delete(PDFName.of("OpenAction"));
    doc.catalog.delete(PDFName.of("AA"));
    for (const page of doc.getPages()) {
      page.node.delete(PDFName.of("AA"));
    }
  }

  if (options.metadata) {
    doc.catalog.delete(PDFName.of("Metadata"));
    delete doc.context.trailerInfo.Info;
  }

  if (options.annotations) {
    try {
      const form = doc.getForm();
      const fields = form.getFields();
      if (fields.length > 0) {
        try {
          form.flatten();
          fieldsFlattened = fields.length;
        } catch {
          /* keep going: the interactive fields are removed below */
        }
      }
    } catch {
      /* no usable AcroForm */
    }
    for (const page of doc.getPages()) {
      const annots = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
      if (annots) {
        annotationsRemoved += annots.size();
        page.node.delete(PDFName.of("Annots"));
      }
    }
    doc.catalog.delete(PDFName.of("AcroForm"));
  }

  if (options.thumbnails) {
    for (const page of doc.getPages()) {
      if (page.node.has(PDFName.of("Thumb"))) {
        page.node.delete(PDFName.of("Thumb"));
        thumbnailsRemoved++;
      }
    }
  }

  const out = await doc.save({ useObjectStreams: true });
  return { bytes: out, attachmentsRemoved, scriptsRemoved, annotationsRemoved, fieldsFlattened, thumbnailsRemoved };
}
