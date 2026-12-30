import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { expectNoErrors, monitor } from "./helpers";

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

async function downloadPdf(page: import("@playwright/test").Page, outName: string, expectedName: string): Promise<string> {
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh", exact: true }).click();
  const download = await dl;
  expect(download.suggestedFilename()).toBe(expectedName);
  const out = test.info().outputPath(outName);
  await download.saveAs(out);
  return out;
}

test.describe("F30 Buat PDF (templates)", () => {
  test("F30-H1 letter template validates the body and builds a one-page PDF", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = monitor(page);
    await page.goto("/#/create");
    await expect(page.getByRole("heading", { level: 1, name: "Buat PDF." })).toBeVisible();

    await page.getByRole("button", { name: "Buat PDF", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText("Isi surat belum diisi");

    await page.getByLabel("Kepada", { exact: true }).fill("Bapak Kepala Desa");
    await page
      .getByLabel("Isi surat", { exact: true })
      .fill("Dengan ini menerangkan bahwa kegiatan belajar mengajar berjalan lancar.");
    await page.getByLabel("Pengirim / penanda tangan", { exact: true }).fill("Siti Rahma");
    await page.getByRole("button", { name: "Buat PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();

    const out = await downloadPdf(page, "surat.pdf", "surat.pdf");
    const doc = await PDFDocument.load(fs.readFileSync(out));
    expect(doc.getPageCount()).toBe(1);
    const text = await pageText(out);
    expect(text).toContain("Surat Keterangan");
    expect(text).toContain("Bapak Kepala Desa");
    expect(text).toContain("kegiatan belajar mengajar berjalan lancar");
    expect(text).toContain("Siti Rahma");
    expectNoErrors(errors);
  });

  test("F30-E1 certificate template makes a landscape page with the name", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/create");
    await page.getByRole("radio", { name: /Sertifikat/ }).click();
    await page.getByLabel("Nama penerima", { exact: true }).fill("Budi Santoso");
    await page.getByLabel("Penerbit", { exact: true }).fill("Akademi pdfkan");
    await page.getByRole("button", { name: "Buat PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();

    const out = await downloadPdf(page, "sertifikat.pdf", "sertifikat.pdf");
    const doc = await PDFDocument.load(fs.readFileSync(out));
    const first = doc.getPage(0);
    expect(Math.round(first.getWidth())).toBe(842);
    expect(Math.round(first.getHeight())).toBe(595);
    const text = await pageText(out);
    expect(text).toContain("Sertifikat Penghargaan");
    expect(text).toContain("Budi Santoso");
    expect(text).toContain("Akademi pdfkan");
    expectNoErrors(errors);
  });

  test("F30-E2 receipt template fills amount, purpose and receiver", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/create");
    await page.getByRole("radio", { name: /Kwitansi/ }).click();
    await page.getByLabel("Jumlah", { exact: true }).fill("Rp 1.500.000");
    await page.getByLabel("Untuk pembayaran", { exact: true }).fill("Jasa desain undangan");
    await page.getByLabel("Penerima", { exact: true }).fill("Ani Wijaya");
    await page.getByRole("button", { name: "Buat PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();

    const out = await downloadPdf(page, "kwitansi.pdf", "kwitansi.pdf");
    const doc = await PDFDocument.load(fs.readFileSync(out));
    expect(doc.getPageCount()).toBe(1);
    const text = await pageText(out);
    expect(text).toContain("KWITANSI");
    expect(text).toContain("Rp 1.500.000");
    expect(text).toContain("Jasa desain undangan");
    expect(text).toContain("Ani Wijaya");
    expectNoErrors(errors);
  });
});
