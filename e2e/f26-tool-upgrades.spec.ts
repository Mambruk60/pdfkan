import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import { unzipSync } from "fflate";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";
const PDF3 = "replica/testdata/sample-3p.pdf";

test.describe("F26 upgrades to existing tools", () => {
  test("merge shows thumbnails and bakes per-file rotation", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/merge");
    await upload(page, [PDF2, PDF3]);
    await expect(page.getByText("2 berkas · 5 halaman")).toBeVisible();
    await expect(page.locator('main img[src^="data:image/png"]')).toHaveCount(2);
    await page.getByRole("button", { name: "Putar sample-2p.pdf 90°" }).click();
    await expect(page.getByText(/diputar 90°/)).toBeVisible();
    await page.getByRole("button", { name: "Gabung PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("merged-rotated.pdf");
    await (await dl).saveAs(path);
    const doc = await PDFDocument.load(fs.readFileSync(path));
    expect(doc.getPageCount()).toBe(5);
    expect(doc.getPages().map((p) => p.getRotation().angle)).toEqual([90, 90, 0, 0, 0]);
    expectNoErrors(errors);
  });

  test("pdf to image exports only the selected pages", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/pdf-to-image");
    await upload(page, [PDF2]);
    await page.getByLabel("Halaman yang diproses").fill("2");
    await page.getByRole("button", { name: "Konversi ke gambar" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("page-2.zip");
    await (await dl).saveAs(path);
    const zip = unzipSync(new Uint8Array(fs.readFileSync(path)));
    expect(Object.keys(zip)).toEqual(["images-002.jpg"]);
    expectNoErrors(errors);
  });

  test("pdf to image rejects a page range outside the document", async ({ page }) => {
    await page.goto("/#/pdf-to-image");
    await upload(page, [PDF2]);
    await page.getByLabel("Halaman yang diproses").fill("9");
    await page.getByRole("button", { name: "Konversi ke gambar" }).click();
    await expect(page.getByRole("alert")).toContainText(/Rentang halaman tidak valid/);
  });

  test("pdf to text extracts only the chosen page", async ({ page }) => {
    await page.goto("/#/pdf-to-text");
    await upload(page, [PDF2]);
    await page.getByLabel("Halaman yang diproses").fill("2");
    await page.getByRole("button", { name: "Ekstrak teks" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const pre = page.locator("pre");
    await expect(pre).toContainText("--- page 2 ---");
    await expect(pre).toContainText("Alpha second page");
    await expect(pre).not.toContainText("Alpha document");
  });

  test("rotate all turns every page and reset clears the rotations", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/rotate-pdf");
    await upload(page, [PDF3]);
    await expect(page.getByRole("button", { name: /Putar halaman 3/ })).toBeVisible();
    await page.getByRole("button", { name: "Putar semua 90°" }).click();
    await page.getByRole("button", { name: "Putar semua 90°" }).click();
    await page.getByRole("button", { name: "Reset putaran" }).click();
    await expect(page.getByRole("button", { name: "Simpan PDF yang diputar" })).toBeDisabled();
    await page.getByRole("button", { name: "Putar semua 90°" }).click();
    await page.getByRole("button", { name: "Simpan PDF yang diputar" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("rotated-all.pdf");
    await (await dl).saveAs(path);
    const doc = await PDFDocument.load(fs.readFileSync(path));
    expect(doc.getPages().map((p) => p.getRotation().angle)).toEqual([90, 90, 90]);
    expectNoErrors(errors);
  });
});
