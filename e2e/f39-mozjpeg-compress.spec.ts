import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from "@cantoo/pdf-lib";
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

async function makeNoiseJpeg(page: Page, width = 1200, height = 900): Promise<string> {
  await page.goto("/");
  const dataUrl = await page.evaluate(
    ([w, h]) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      const img = ctx.createImageData(w, h);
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
    },
    [width, height]
  );
  const path = test.info().outputPath(`noise-${width}x${height}.jpg`);
  fs.writeFileSync(path, Buffer.from(dataUrl.split(",")[1], "base64"));
  return path;
}

async function downloadPdf(page: Page, outName: string): Promise<string> {
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh", exact: true }).click();
  const download = await dl;
  const out = test.info().outputPath(outName);
  await download.saveAs(out);
  return out;
}

/** image-only PDF (big noisy photo) merged after a text PDF -> 3 pages: text, text, photo. */
async function makeMergedFixture(page: Page): Promise<string> {
  const jpg = await makeNoiseJpeg(page);
  await page.goto("/#/image-to-pdf");
  await upload(page, [jpg]);
  await expect(page.getByText("1 gambar")).toBeVisible();
  await page.getByRole("button", { name: "Buat PDF" }).click();
  await expect(page.getByText("Siap disimpan")).toBeVisible();
  const photoPdf = await downloadPdf(page, "photo.pdf");

  await page.goto("/#/merge");
  await upload(page, [PDF2, photoPdf]);
  await expect(page.getByText("2 berkas · 3 halaman")).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Gabung PDF" }).click();
  await expect(page.getByText("Siap disimpan")).toBeVisible();
  return downloadPdf(page, "merged-text-photo.pdf");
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
    const out = await downloadPdf(page, "compressed-high.pdf");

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
    const out = await downloadPdf(page, "compressed-target.pdf");

    expect(fs.statSync(out).size).toBeLessThanOrEqual(500 * 1024);
    const lines = await pageLines(out);
    expect(lines[0]).toContain("Alpha document");
    expect(lines[1]).toContain("Alpha second page");
    expectNoErrors(errors);
  });

  test("F39-E2 a large photo is Lanczos-downscaled before MozJPEG", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = monitor(page);
    const jpg = await makeNoiseJpeg(page, 2600, 1800);
    await page.goto("/#/image-to-pdf");
    await upload(page, [jpg]);
    await expect(page.getByText("1 gambar")).toBeVisible();
    await page.getByRole("button", { name: "Buat PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const photoPdf = await downloadPdf(page, "big-photo.pdf");
    const original = fs.statSync(photoPdf).size;

    await page.goto("/#/compress");
    await upload(page, [photoPdf]);
    await page.getByRole("radio", { name: /Kualitas tinggi/ }).click();
    await page.getByRole("main").getByRole("button", { name: "Kompres PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 120_000 });
    const out = await downloadPdf(page, "big-photo-compressed.pdf");
    expect(fs.statSync(out).size).toBeLessThan(original);

    const doc = await PDFDocument.load(fs.readFileSync(out));
    let maxEdge = 0;
    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
      if (!(obj instanceof PDFRawStream)) continue;
      const subtype = obj.dict.get(PDFName.of("Subtype"));
      if (!(subtype instanceof PDFName) || subtype.decodeText() !== "Image") continue;
      const w = obj.dict.get(PDFName.of("Width"));
      const h = obj.dict.get(PDFName.of("Height"));
      if (w instanceof PDFNumber && h instanceof PDFNumber) {
        maxEdge = Math.max(maxEdge, w.asNumber(), h.asNumber());
      }
    }
    expect(maxEdge).toBeGreaterThan(0);
    expect(maxEdge).toBeLessThanOrEqual(2200);
    expectNoErrors(errors);
  });
});
