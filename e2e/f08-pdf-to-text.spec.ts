import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F08 PDF to Text", () => {
  test("F08-H1 fast scan extracts the text layer", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/pdf-to-text");
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Ekstrak teks" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.locator("pre")).toContainText("Alpha document");
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("extracted.txt");
    expectNoErrors(errors);
  });

  test("F08-E1 Deep OCR mode is available and explained", async ({ page }) => {
    await page.goto("/#/pdf-to-text");
    await upload(page, [PDF2]);
    await page.getByRole("radio", { name: /ocr mendalam/i }).click();
    await expect(page.getByText(/OCR lebih lambat/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Ekstrak teks" })).toBeEnabled();
  });

  test("F08-E2 Deep OCR reads a rendered page", async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/#/pdf-to-text");
    await upload(page, [PDF2]);
    await page.getByRole("radio", { name: /ocr mendalam/i }).click();
    await page.getByRole("button", { name: "Ekstrak teks" }).click();
    await expect(page.locator("pre")).toContainText("Alpha", { timeout: 180_000 });
  });

  test("F08-N1 a PDF without a text layer reports an error", async ({ page }) => {
    // make an image-only PDF with the app itself
    await page.goto("/#/image-to-pdf");
    await upload(page, ["replica/testdata/test-image.png"]);
    await page.getByRole("button", { name: "Buat PDF" }).click();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const file = test.info().outputPath("image-only.pdf");
    await (await dl).saveAs(file);

    await page.goto("/#/pdf-to-text");
    await upload(page, [file]);
    await page.getByRole("button", { name: "Ekstrak teks" }).click();
    await expect(page.getByRole("alert")).toContainText(/lapisan teks/i);
  });
});
