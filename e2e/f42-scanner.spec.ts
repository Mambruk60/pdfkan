import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import { expectNoErrors, monitor, upload } from "./helpers";

const IMAGE = "replica/testdata/test-image.png";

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