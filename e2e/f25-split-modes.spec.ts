import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import { unzipSync } from "fflate";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF3 = "replica/testdata/sample-3p.pdf";
const FORM = "replica/testdata/form-sample.pdf";

test.describe("F25 Split PDF extra modes", () => {
  test("splits selected pages every N pages into a ZIP", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/split");
    await upload(page, [PDF3]);
    await expect(page.getByRole("button", { name: "Halaman 3" })).toBeVisible();
    await page.getByRole("radio", { name: /Per N halaman/ }).click();
    await page.getByLabel("Halaman per berkas").fill("2");
    await page.getByRole("button", { name: /Ekstrak 3 halaman/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText("2 bagian dibuat (2 halaman per berkas).")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-3p-split-parts.zip");
    const zipPath = test.info().outputPath("chunks.zip");
    await (await dl).saveAs(zipPath);
    const zip = unzipSync(new Uint8Array(fs.readFileSync(zipPath)));
    expect(Object.keys(zip).sort()).toEqual(["sample-3p-split-01.pdf", "sample-3p-split-02.pdf"]);
    const first = await PDFDocument.load(zip["sample-3p-split-01.pdf"]);
    const second = await PDFDocument.load(zip["sample-3p-split-02.pdf"]);
    expect(first.getPageCount()).toBe(2);
    expect(second.getPageCount()).toBe(1);
    expectNoErrors(errors);
  });

  test("split every N pages returns a single PDF when only one part is needed", async ({ page }) => {
    await page.goto("/#/split");
    await upload(page, [PDF3]);
    await expect(page.getByRole("button", { name: "Halaman 3" })).toBeVisible();
    await page.getByRole("radio", { name: /Per N halaman/ }).click();
    await page.getByLabel("Halaman per berkas").fill("10");
    await page.getByRole("button", { name: /Ekstrak 3 halaman/ }).click();
    await expect(page.getByText("1 bagian dibuat (10 halaman per berkas).")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-3p-split.pdf");
  });

  test("splits into parts that stay under a target size in KB", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/split");
    await upload(page, [PDF3]);
    await expect(page.getByRole("button", { name: "Halaman 3" })).toBeVisible();
    await page.getByRole("radio", { name: /Per ukuran/ }).click();
    await expect(page.getByLabel("Target ukuran per berkas (KB)")).toHaveValue("500");
    await page.getByRole("button", { name: "200 KB", exact: true }).click();
    await expect(page.getByLabel("Target ukuran per berkas (KB)")).toHaveValue("200");
    await page.getByLabel("Target ukuran per berkas (KB)").fill("1");
    await page.getByRole("button", { name: /Ekstrak 3 halaman/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText(/3 bagian dibuat/)).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-3p-split-size.zip");
    const zipPath = test.info().outputPath("by-size.zip");
    await (await dl).saveAs(zipPath);
    const zip = unzipSync(new Uint8Array(fs.readFileSync(zipPath)));
    const names = Object.keys(zip).sort();
    expect(names).toHaveLength(3);
    for (const name of names) {
      expect(zip[name].byteLength).toBeLessThanOrEqual(1024);
      const part = await PDFDocument.load(zip[name]);
      expect(part.getPageCount()).toBe(1);
    }
    expectNoErrors(errors);
  });

  test("reports a single page that cannot fit the size target", async ({ page }) => {
    await page.goto("/#/split");
    await upload(page, [FORM]);
    await page.getByRole("radio", { name: /Per ukuran/ }).click();
    await page.getByLabel("Target ukuran per berkas (KB)").fill("1");
    await page.getByRole("button", { name: /Ekstrak 1 halaman/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText(/1 halaman melebihi target dan disimpan sendiri/)).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("form-sample-split.pdf");
  });
});
