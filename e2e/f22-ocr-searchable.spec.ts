import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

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

test.describe("F22 OCR Searchable PDF", () => {
  test("adds an invisible searchable text layer to a scanned PDF", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = monitor(page);

    await page.goto("/");
    const dataUrl = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 1000;
      c.height = 360;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#000000";
      ctx.font = "bold 72px sans-serif";
      ctx.fillText("Halo Dunia 123", 60, 190);
      return c.toDataURL("image/png");
    });
    const imgPath = test.info().outputPath("scan-text.png");
    fs.writeFileSync(imgPath, Buffer.from(dataUrl.split(",")[1], "base64"));

    await page.goto("/#/image-to-pdf");
    await upload(page, [imgPath]);
    await page.getByRole("button", { name: "Buat PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dlScan = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const scanPath = test.info().outputPath("scan.pdf");
    await (await dlScan).saveAs(scanPath);
    expect(fs.statSync(scanPath).size).toBeGreaterThan(1000);

    await page.goto("/#/ocr-pdf");
    await upload(page, [scanPath]);
    await page.getByRole("button", { name: "Buat PDF searchable" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 120_000 });
    await expect(page.getByText(/halaman diberi lapisan teks/)).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const outPath = test.info().outputPath("scan-searchable.pdf");
    await (await dl).saveAs(outPath);

    const doc = await PDFDocument.load(fs.readFileSync(outPath));
    expect(doc.getPageCount()).toBe(1);
    const text = await pageText(outPath);
    expect(text).toMatch(/Halo/i);
    expect(text).toContain("123");
    expectNoErrors(errors);
  });

  test("a PDF that already has a text layer is reported cleanly", async ({ page }) => {
    await page.goto("/#/ocr-pdf");
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Buat PDF searchable" }).click();
    await expect(page.getByRole("alert")).toContainText(/sudah memiliki lapisan teks/i);
    await expect(page.getByText("Siap disimpan")).toHaveCount(0);
  });
});
