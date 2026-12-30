import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";
const PDF3 = "replica/testdata/sample-3p.pdf";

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

async function makeImageOnlyPdf(page: Page): Promise<string> {
  await page.goto("/#/image-to-pdf");
  await upload(page, ["replica/testdata/test-image.png"]);
  await expect(page.getByText("1 gambar")).toBeVisible();
  await page.getByRole("button", { name: "Buat PDF" }).click();
  await expect(page.getByText("Siap disimpan")).toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh", exact: true }).click();
  const download = await dl;
  const out = test.info().outputPath("image-only.pdf");
  await download.saveAs(out);
  return out;
}

test.describe("F35 Job system & worker", () => {
  test("F35-H1 merge runs in a Web Worker and produces a valid 5-page PDF", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/merge");
    await page.evaluate(() => {
      const w = window as unknown as { __mergeEngine?: string };
      w.__mergeEngine = "";
      window.addEventListener("pdfkan:merge-engine", (e) => {
        w.__mergeEngine = (e as CustomEvent<{ engine: string }>).detail.engine;
      });
    });
    await upload(page, [PDF2, PDF3]);
    await expect(page.getByText("2 berkas · 5 halaman")).toBeVisible();
    await page.getByRole("main").getByRole("button", { name: "Gabung PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const engine = await page.evaluate(() => (window as unknown as { __mergeEngine?: string }).__mergeEngine);
    expect(engine).toBe("worker");

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const out = test.info().outputPath("merged-worker.pdf");
    await (await dl).saveAs(out);
    const doc = await PDFDocument.load(fs.readFileSync(out));
    expect(doc.getPageCount()).toBe(5);
    const text = await pageText(out);
    expect(text).toContain("Alpha document");
    expect(text).toContain("Bravo three");
    expectNoErrors(errors);
  });

  test("F35-E1 a batch job without a text layer fails with a named error", async ({ page }) => {
    const errors = monitor(page);
    const imageOnly = await makeImageOnlyPdf(page);
    await page.goto("/#/batch");
    await upload(page, [imageOnly]);
    await expect(page.getByText("image-only.pdf", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Jalankan batch" }).click();
    await expect(page.getByText(/gagal: Tidak ada lapisan teks/)).toBeVisible();
    await expect(page.getByRole("alert").last()).toContainText("Semua berkas gagal diproses");
    await expect(page.getByText("Siap disimpan")).toHaveCount(0);
    expectNoErrors(errors);
  });
});
