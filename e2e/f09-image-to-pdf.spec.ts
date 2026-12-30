import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import { expectNoErrors, monitor, upload } from "./helpers";

const IMAGE = "replica/testdata/test-image.png";
const TALL = "replica/testdata/test-tall.png";

test.describe("F09 Image to PDF", () => {
  test("F09-H1 converts a PNG into a PDF", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/image-to-pdf");
    await upload(page, [IMAGE]);
    await expect(page.getByText("1 gambar")).toBeVisible();
    await page.getByRole("button", { name: "Buat PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("images-to-pdf.pdf");
    expectNoErrors(errors);
  });

  test("F09-E1 reorders images and fits them to A4 with a margin", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/image-to-pdf");
    await upload(page, [TALL, IMAGE]);
    await expect(page.getByText("2 gambar")).toBeVisible();
    await expect(page.getByText("test-tall.png")).toBeVisible();
    // Move the landscape photo in front of the portrait one.
    await page.getByRole("button", { name: "Pindahkan test-image.png naik" }).click();
    const names = page.locator("main").getByText(/test-(image|tall)\.png/);
    await expect(names.nth(0)).toHaveText("test-image.png");

    await page.getByRole("radio", { name: /A4/ }).click();
    await page.getByRole("radio", { name: /10 mm/ }).click();
    await page.getByRole("button", { name: "Buat PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("a4-images.pdf");
    await (await dl).saveAs(path);

    const doc = await PDFDocument.load(fs.readFileSync(path));
    expect(doc.getPageCount()).toBe(2);
    const first = doc.getPage(0);
    const second = doc.getPage(1);
    // Landscape photo first => landscape A4; portrait second => portrait A4.
    expect(Math.round(first.getWidth())).toBe(842);
    expect(Math.round(first.getHeight())).toBe(595);
    expect(Math.round(second.getWidth())).toBe(595);
    expect(Math.round(second.getHeight())).toBe(842);
    expectNoErrors(errors);
  });
});
