import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

async function pageLines(path: string): Promise<string[]> {
  const data = new Uint8Array(fs.readFileSync(path));
  const doc = await pdfjs.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
  }).promise;
  try {
    const out: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      out.push(
        content.items
          .map((item: { str?: string }) => item.str ?? "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim()
      );
    }
    return out;
  } finally {
    await doc.destroy();
  }
}

async function makeNoiseJpeg(page: Page): Promise<string> {
  await page.goto("/");
  const dataUrl = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 900;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(1200, 900);
    let seed = 123456789;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = rand() * 256;
      img.data[i + 1] = rand() * 256;
      img.data[i + 2] = rand() * 256;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL("image/jpeg", 0.95);
  });
  const path = test.info().outputPath("noise.jpg");
  fs.writeFileSync(path, Buffer.from(dataUrl.split(",")[1], "base64"));
  return path;
}

/** image-only PDF (big noisy photo) merged after a text PDF -> 3 pages: text, text, photo. */
async function makeMergedFixture(page: Page): Promise<string> {
  const jpg = await makeNoiseJpeg(page);
  await page.goto("/#/image-to-pdf");
  await upload(page, [jpg]);
  await expect(page.getByText("1 gambar")).toBeVisible();
  await page.getByRole("button", { name: "Buat PDF" }).click();
  await expect(page.getByText("Siap disimpan")).toBeVisible();
  const dl1 = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh", exact: true }).click();
  const photoPdf = test.info().outputPath("photo.pdf");
  await (await dl1).saveAs(photoPdf);

  await page.goto("/#/merge");
  await upload(page, [PDF2, photoPdf]);
  await expect(page.getByText("2 berkas · 3 halaman")).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Gabung PDF" }).click();
  await expect(page.getByText("Siap disimpan")).toBeVisible();
  const dl2 = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh", exact: true }).click();
  const merged = test.info().outputPath("merged-text-photo.pdf");
  await (await dl2).saveAs(merged);
  return merged;
}

test.describe("F39 MozJPEG image compression inside PDF", () => {
  test("F39-H1 high quality compress re-encodes images and keeps the text layer", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = monitor(page);
    const merged = await makeMergedFixture(page);
    const original = fs.statSync(merged).size;
    expect(original).toBeGreaterThan(700 * 1024);

    await page.goto("/#/compress");
    await upload(page, [merged]);
    await page.getByRole("radio", { name: /Kualitas tinggi/ }).click();
    await page.getByRole("main").getByRole("button", { name: "Kompres PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 90_000 });
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const out = test.info().outputPath("compressed-high.pdf");
    await (await dl).saveAs(out);

    const compressed = fs.statSync(out).size;
    expect(compressed).toBeLessThan(original * 0.85);
    const doc = await PDFDocument.load(fs.readFileSync(out));
    expect(doc.getPageCount()).toBe(3);
    const lines = await pageLines(out);
    expect(lines[0]).toContain("Alpha document");
    expect(lines[1]).toContain("Alpha second page");
    expectNoErrors(errors);
  });

  test("F39-E1 target size is reached by optimising images without rasterising text", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = monitor(page);
    const merged = await makeMergedFixture(page);

    await page.goto("/#/compress");
    await upload(page, [merged]);
    await page.getByRole("radio", { name: /Target ukuran/ }).click();
    await page.getByRole("button", { name: "500 KB", exact: true }).click();
    await page.getByRole("main").getByRole("button", { name: "Kompres PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 120_000 });
    await expect(page.getByText(/Target tercapai \(gambar dioptimalkan/)).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const out = test.info().outputPath("compressed-target.pdf");
    await (await dl).saveAs(out);

    expect(fs.statSync(out).size).toBeLessThanOrEqual(500 * 1024);
    const lines = await pageLines(out);
    expect(lines[0]).toContain("Alpha document");
    expect(lines[1]).toContain("Alpha second page");
    expectNoErrors(errors);
  });
});
