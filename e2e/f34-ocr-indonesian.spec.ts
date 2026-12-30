import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

async function makeIndonesianImage(page: Page): Promise<string> {
  await page.goto("/");
  const dataUrl = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1000;
    c.height = 520;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 1000, 520);
    ctx.fillStyle = "#000000";
    ctx.textAlign = "center";
    ctx.font = "bold 64px Arial, sans-serif";
    ctx.fillText("SURAT KETERANGAN", 500, 200);
    ctx.font = "44px Arial, sans-serif";
    ctx.fillText("Nomor sepuluh", 500, 320);
    return c.toDataURL("image/jpeg", 0.95);
  });
  const path = test.info().outputPath("indonesian-scan.jpg");
  fs.writeFileSync(path, Buffer.from(dataUrl.split(",")[1], "base64"));
  return path;
}

test.describe("F34 OCR Bahasa Indonesia", () => {
  test("F34-H1 deep OCR with the Indonesian model reads an image-only PDF", async ({ page }) => {
    test.setTimeout(240_000);
    const errors = monitor(page);
    const image = await makeIndonesianImage(page);

    // build an image-only PDF with the app itself
    await page.goto("/#/image-to-pdf");
    await upload(page, [image]);
    await expect(page.getByText("1 gambar")).toBeVisible();
    await page.getByRole("button", { name: "Buat PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const download = await dl;
    const scanPath = test.info().outputPath("indonesian-scan.pdf");
    await download.saveAs(scanPath);

    await page.goto("/#/pdf-to-text");
    await upload(page, [scanPath]);
    await page.getByRole("radio", { name: /ocr mendalam/i }).click();
    await page.getByRole("radio", { name: "Indonesia", exact: true }).click();
    await page.getByRole("button", { name: "Ekstrak teks" }).click();
    await expect(page.locator("pre")).toContainText(/keterangan/i, { timeout: 180_000 });
    expectNoErrors(errors);
  });

  test("F34-E1 searchable OCR offers the Indonesian model", async ({ page }) => {
    await page.goto("/#/ocr-pdf");
    await upload(page, [PDF2]);
    await expect(page.getByRole("radio", { name: "Indonesia", exact: true })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Inggris + Indonesia", exact: true })).toBeVisible();
  });
});
