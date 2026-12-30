import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import { unzipSync, strFromU8 } from "fflate";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";
const PDF3 = "replica/testdata/sample-3p.pdf";

test.describe("F33 Batch", () => {
  test("F33-H1 extracts text from several PDFs and zips the results", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = monitor(page);
    await page.goto("/#/batch");
    await expect(page.getByRole("heading", { level: 1, name: "Batch." })).toBeVisible();
    await upload(page, [PDF2, PDF3]);
    await expect(page.getByText("sample-2p.pdf", { exact: true })).toBeVisible();
    await expect(page.getByText("sample-3p.pdf", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Jalankan batch" }).click();
    await expect(page.getByText(/2 berkas selesai · dijadikan satu ZIP/)).toBeVisible();
    await expect(page.getByText("Siap disimpan")).toBeVisible();

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const download = await dl;
    expect(download.suggestedFilename()).toBe("batch-hasil.zip");
    const out = test.info().outputPath("batch-hasil.zip");
    await download.saveAs(out);

    const entries = unzipSync(new Uint8Array(fs.readFileSync(out)));
    expect(Object.keys(entries).sort()).toEqual(["sample-2p-teks.txt", "sample-3p-teks.txt"]);
    expect(strFromU8(entries["sample-2p-teks.txt"])).toContain("Alpha document");
    expect(strFromU8(entries["sample-3p-teks.txt"])).toContain("Bravo one");
    expectNoErrors(errors);
  });

  test("F33-E1 removes a file, switches the operation and zips a valid dark PDF", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = monitor(page);
    await page.goto("/#/batch");
    await upload(page, [PDF2, PDF3]);
    await expect(page.getByText("sample-3p.pdf", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Hapus sample-3p.pdf dari batch" }).click();
    await expect(page.getByText("sample-3p.pdf", { exact: true })).toHaveCount(0);
    await page.getByRole("radio", { name: /Mode gelap/ }).click();
    await page.getByRole("button", { name: "Jalankan batch" }).click();
    await expect(page.getByText(/1 berkas selesai · dijadikan satu ZIP/)).toBeVisible();

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const download = await dl;
    const out = test.info().outputPath("batch-gelap.zip");
    await download.saveAs(out);
    const entries = unzipSync(new Uint8Array(fs.readFileSync(out)));
    expect(Object.keys(entries)).toEqual(["sample-2p-gelap.pdf"]);
    const doc = await PDFDocument.load(entries["sample-2p-gelap.pdf"]);
    expect(doc.getPageCount()).toBe(2);
    expectNoErrors(errors);
  });
});
