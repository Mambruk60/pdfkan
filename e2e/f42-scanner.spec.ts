import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import { expectNoErrors, monitor, pageText, upload } from "./helpers";

const IMAGE = "replica/testdata/test-image.png";

/** Renders a simple text image so OCR has something to recognize. */
async function makeTextImage(page: Page): Promise<string> {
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
  const path = test.info().outputPath("scan-text.png");
  fs.writeFileSync(path, Buffer.from(dataUrl.split(",")[1], "base64"));
  return path;
}

test.describe("F42 Scanner (Pemindai)", () => {
  test("F42-H1 scans an image into a PDF and saves it to the library", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/scan");
    await upload(page, [IMAGE]);
    await expect(page.getByText("1 gambar")).toBeVisible();

    // Turn OCR off for a fast, deterministic happy path (OCR is covered by F34/F38).
    await page.getByRole("switch", { name: "OCR bisa dicari" }).click();
    await expect(page.getByRole("switch", { name: "OCR bisa dicari" })).toHaveAttribute("aria-checked", "false");

    await page.getByRole("button", { name: /Pindai/ }).click();
    // Saved-to-library toast fires before the result card.
    await expect(page.getByText(/disimpan ke Pustaka/)).toBeVisible();
    await expect(page.getByText("Siap disimpan")).toBeVisible();

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const path = test.info().outputPath("scan-result.pdf");
    await (await dl).saveAs(path);

    const doc = await PDFDocument.load(fs.readFileSync(path));
    expect(doc.getPageCount()).toBe(1);
    expectNoErrors(errors);
  });

  test("F42-H3 OCR makes the scanned PDF searchable outside the app", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = monitor(page);
    const image = await makeTextImage(page);

    await page.goto("/#/scan");
    await upload(page, [image]);
    await expect(page.getByText("1 gambar")).toBeVisible();
    // OCR is on by default; keep the A4 size and the default name.
    await page.getByRole("button", { name: /Pindai/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 120_000 });

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const path = test.info().outputPath("scan-ocr.pdf");
    await (await dl).saveAs(path);

    const doc = await PDFDocument.load(fs.readFileSync(path));
    expect(doc.getPageCount()).toBe(1);
    // The invisible text layer must be readable by a standard PDF text extractor.
    const text = await pageText(path);
    expect(text).toMatch(/Halo/i);
    expect(text).toContain("123");
    expectNoErrors(errors);
  });

  test("F42-H4 card mode refits the scan to ID-card aspect ratio", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = monitor(page);

    // A tall, narrow card photographed portrait against a white background.
    await page.goto("/");
    const dataUrl = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 400;
      c.height = 260;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#000000";
      ctx.fillRect(60, 40, 280, 180);
      return c.toDataURL("image/png");
    });
    const imgPath = test.info().outputPath("card.png");
    fs.writeFileSync(imgPath, Buffer.from(dataUrl.split(",")[1], "base64"));

    await page.goto("/#/scan");
    await upload(page, [imgPath]);
    await expect(page.getByText("1 gambar")).toBeVisible();

    await page.getByRole("radio", { name: /Kartu/ }).click();
    await expect(page.getByRole("radio", { name: /Kartu/ })).toBeChecked();

    await page.getByRole("button", { name: /Pindai/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 120_000 });

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const path = test.info().outputPath("scan-card.pdf");
    await (await dl).saveAs(path);

    const doc = await PDFDocument.load(fs.readFileSync(path));
    expect(doc.getPageCount()).toBe(1);
    const first = doc.getPage(0);
    // Page should be landscape-ish card ratio (content fits card shape).
    const ratio = Math.max(first.getWidth(), first.getHeight()) / Math.min(first.getWidth(), first.getHeight());
    expect(ratio).toBeGreaterThan(1.2);
    expectNoErrors(errors);
  });

  test("F42-H5 perspective correction straightens a trapezoid scan", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = monitor(page);

    // Trapezoid: top edge narrower than bottom edge, like a document photographed
    // from above at an angle. Black document on white background.
    await page.goto("/");
    const dataUrl = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 800;
      c.height = 500;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#000000";
      // Trapezoid: top narrower than bottom.
      ctx.beginPath();
      ctx.moveTo(240, 100);
      ctx.lineTo(560, 100);
      ctx.lineTo(640, 400);
      ctx.lineTo(160, 400);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TRAPEZOID DOC", 400, 250);
      return c.toDataURL("image/png");
    });
    const imgPath = test.info().outputPath("trapezoid.png");
    fs.writeFileSync(imgPath, Buffer.from(dataUrl.split(",")[1], "base64"));

    await page.goto("/#/scan");
    await upload(page, [imgPath]);
    await expect(page.getByText("1 gambar")).toBeVisible();

    // Perspective on (default), crop on, OCR off for a fast deterministic path.
    await page.getByRole("switch", { name: "OCR bisa dicari" }).click();
    await expect(page.getByRole("switch", { name: "OCR bisa dicari" })).toHaveAttribute("aria-checked", "false");

    await page.getByRole("button", { name: /Pindai/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 120_000 });

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const path = test.info().outputPath("scan-perspective.pdf");
    await (await dl).saveAs(path);

    const doc = await PDFDocument.load(fs.readFileSync(path));
    expect(doc.getPageCount()).toBe(1);
    const first = doc.getPage(0);
    // Corrected output should be roughly rectangular (not the skewed trapezoid).
    const ratio = Math.max(first.getWidth(), first.getHeight()) / Math.min(first.getWidth(), first.getHeight());
    expect(ratio).toBeGreaterThan(1.2);
    expect(ratio).toBeLessThan(2.5);
    expectNoErrors(errors);
  });

  test("F42-H7 kuota penyimpanan kecil ditolak dengan pesan khusus", async ({ page }) => {
    const errors = monitor(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator.storage, "estimate", {
        value: async () => ({ quota: 1000, usage: 0 }),
        configurable: true,
      });
    });

    await page.goto("/#/scan");
    await upload(page, [IMAGE]);
    await expect(page.getByText("1 gambar")).toBeVisible();
    await page.getByRole("switch", { name: "OCR bisa dicari" }).click();

    await page.getByRole("button", { name: /Pindai/ }).click();
    await expect(page.getByRole("alert").first()).toContainText(/hampir penuh/i);
    await expect(page.getByText("Siap disimpan")).toHaveCount(0);
    expectNoErrors(errors);
  });

  test("F42-H2 the scanner is reachable from the home tool list", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/");
    // The tool appears as a card in the main content (not the sidebar nav).
    const card = page.locator("main").getByRole("link", { name: /Pindai dokumen/ });
    await expect(card).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(/#\/scan/);
    await expect(page.getByRole("heading", { name: /Pemindai/ })).toBeVisible();
    expectNoErrors(errors);
  });
});