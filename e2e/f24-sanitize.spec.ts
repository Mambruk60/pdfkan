import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFArray, PDFDocument, PDFName } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { expectNoErrors, monitor, upload } from "./helpers";

const DIRTY = "replica/testdata/dirty-sample.pdf";
const FORM = "replica/testdata/form-sample.pdf";

async function pageText(path: string): Promise<string> {
  const data = new Uint8Array(fs.readFileSync(path));
  const doc = await pdfjs.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
  }).promise;
  try {
    let out = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      out += content.items
        .map((item: { str?: string }) => item.str ?? "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      out += "\n";
    }
    return out;
  } finally {
    await doc.destroy();
  }
}

test.describe("F24 Bersihkan PDF (sanitize)", () => {
  test("removes metadata, attachments, scripts, and annotations while keeping page text", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/sanitize-pdf");
    await upload(page, [DIRTY]);
    await expect(page.getByRole("switch", { name: "Metadata & XMP" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "Bersihkan PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText(/metadata dibersihkan/)).toBeVisible();
    await expect(page.getByText(/1 lampiran dihapus/)).toBeVisible();
    await expect(page.getByText(/1 skrip\/aksi dihapus/)).toBeVisible();
    await expect(page.getByText(/1 anotasi dihapus/)).toBeVisible();

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("dirty-sample-clean.pdf");
    const outPath = test.info().outputPath("dirty-clean.pdf");
    await (await dl).saveAs(outPath);

    const raw = fs.readFileSync(outPath);
    const doc = await PDFDocument.load(raw, { updateMetadata: false });
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getTitle() ?? "").toBe("");
    expect(doc.getAuthor() ?? "").toBe("");
    expect(doc.getSubject() ?? "").toBe("");
    expect(doc.getKeywords() ?? "").toBe("");
    expect(doc.getAttachments()).toHaveLength(0);
    expect(doc.getDocumentJavaScripts()).toHaveLength(0);
    const annots = doc.getPage(0).node.lookupMaybe(PDFName.of("Annots"), PDFArray);
    expect(annots?.size() ?? 0).toBe(0);
    expect(raw.includes(Buffer.from("Rahasia"))).toBe(false);
    expect(raw.includes(Buffer.from("Komentar rahasia"))).toBe(false);
    expect(await pageText(outPath)).toContain("Alpha document");
    expectNoErrors(errors);
  });

  test("respects the toggles: metadata can be kept", async ({ page }) => {
    await page.goto("/#/sanitize-pdf");
    await upload(page, [DIRTY]);
    await page.getByRole("switch", { name: "Metadata & XMP" }).click();
    await expect(page.getByRole("switch", { name: "Metadata & XMP" })).toHaveAttribute("aria-checked", "false");
    await page.getByRole("button", { name: "Bersihkan PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const outPath = test.info().outputPath("dirty-keep-meta.pdf");
    await (await dl).saveAs(outPath);
    const doc = await PDFDocument.load(fs.readFileSync(outPath), { updateMetadata: false });
    expect(doc.getTitle()).toBe("Rahasia");
    expect(doc.getAuthor()).toBe("Budi");
    expect(doc.getAttachments()).toHaveLength(0);
    const annots = doc.getPage(0).node.lookupMaybe(PDFName.of("Annots"), PDFArray);
    expect(annots?.size() ?? 0).toBe(0);
  });

  test("flattens interactive forms before removing field annotations", async ({ page }) => {
    await page.goto("/#/sanitize-pdf");
    await upload(page, [FORM]);
    await page.getByRole("button", { name: "Bersihkan PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText(/kolom formulir diratakan/)).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const outPath = test.info().outputPath("form-clean.pdf");
    await (await dl).saveAs(outPath);
    const doc = await PDFDocument.load(fs.readFileSync(outPath), { updateMetadata: false });
    expect(doc.getForm().getFields()).toHaveLength(0);
    expect(await pageText(outPath)).toContain("Formulir uji pdfkan");
  });
});
