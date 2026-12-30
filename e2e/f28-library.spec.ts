import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import { expectA11y, expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";
const PDF3 = "replica/testdata/sample-3p.pdf";

test.describe("F28 Library / Pustaka", () => {
  test("F28-H1 stores a PDF with favorite, folder, tags and text search", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = monitor(page);
    await page.goto("/#/library");
    await expect(page.getByRole("heading", { level: 1, name: "Pustaka." })).toBeVisible();
    await expect(page.getByText("Pustaka masih kosong.")).toBeVisible();

    await upload(page, [PDF2]);
    await expect(page.getByText("sample-2p.pdf", { exact: true })).toBeVisible();
    await expect(page.getByText(/2 halaman/)).toBeVisible();

    // favorite filter
    await page.getByRole("button", { name: "Favoritkan sample-2p.pdf" }).click();
    await page.getByRole("button", { name: "Favorit (1)" }).click();
    await expect(page.getByText("sample-2p.pdf", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Semua (1)" }).click();

    // folder: create, assign, count
    await page.getByRole("button", { name: "+ Folder baru" }).click();
    await page.getByLabel("Nama folder baru").fill("Kerja");
    await page.getByRole("button", { name: "Buat folder" }).click();
    await expect(page.getByRole("button", { name: "Kerja (0)" })).toBeVisible();
    await page.getByLabel("Folder untuk sample-2p.pdf").selectOption({ label: "Kerja" });
    await expect(page.getByRole("button", { name: "Kerja (1)" })).toBeVisible();

    // tags
    await page.getByRole("button", { name: "Tambah tag sample-2p.pdf" }).click();
    await page.getByLabel("Tag untuk sample-2p.pdf").fill("laporan, penting");
    await page.getByRole("button", { name: "Simpan tag" }).click();
    await expect(page.getByText("#laporan")).toBeVisible();
    await expect(page.getByText("#penting")).toBeVisible();

    // search by tag, then by text inside the PDF, then a miss
    const search = page.getByLabel("Cari di Pustaka");
    await search.fill("laporan");
    await expect(page.getByText(/1 dari 1 dokumen cocok/)).toBeVisible();
    await search.fill("Alpha document");
    await expect(page.getByText(/1 dari 1 dokumen cocok/)).toBeVisible();
    await search.fill("zzzz-tidak-ada");
    await expect(page.getByText("Tidak ada yang cocok.")).toBeVisible();
    await search.fill("");
    await expectA11y(page);

    // download
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh sample-2p.pdf" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-2p.pdf");
    expectNoErrors(errors);
  });

  test("F28-E1 saves tool results and keeps an older version when the same name is saved again", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = monitor(page);

    // version 1: merge sample-2p.pdf -> merged.pdf (2 pages)
    await page.goto("/#/merge");
    await upload(page, [PDF2]);
    await expect(page.getByText("1 berkas")).toBeVisible();
    await page.getByRole("main").getByRole("button", { name: "Gabung PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await page.getByRole("button", { name: "Simpan ke Pustaka" }).click();
    await expect(page.getByRole("button", { name: "Tersimpan di Pustaka" })).toBeDisabled();

    // version 2: merge sample-3p.pdf with the same output name -> merged.pdf (3 pages)
    await page.getByRole("button", { name: "Mulai sesi baru" }).click();
    await upload(page, [PDF3]);
    await expect(page.getByText("1 berkas")).toBeVisible();
    await page.getByRole("main").getByRole("button", { name: "Gabung PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await page.getByRole("button", { name: "Simpan ke Pustaka" }).click();
    await expect(page.getByRole("button", { name: "Tersimpan di Pustaka" })).toBeDisabled();

    await page.goto("/#/library");
    await expect(page.getByText("merged.pdf", { exact: true })).toBeVisible();
    await expect(page.getByText(/3 halaman/)).toBeVisible();
    await page.getByRole("button", { name: "Riwayat versi merged.pdf" }).click();
    await expect(page.getByText(/^Versi 1/)).toBeVisible();

    // the older version still holds the 2-page merge
    const dlV1 = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh versi 1" }).click();
    const downloadV1 = await dlV1;
    expect(downloadV1.suggestedFilename()).toBe("merged-v1.pdf");
    const v1Path = test.info().outputPath("merged-v1.pdf");
    await downloadV1.saveAs(v1Path);
    expect((await PDFDocument.load(fs.readFileSync(v1Path))).getPageCount()).toBe(2);

    // the current version is the 3-page merge
    const dlCur = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh merged.pdf" }).click();
    const downloadCur = await dlCur;
    const curPath = test.info().outputPath("merged-current.pdf");
    await downloadCur.saveAs(curPath);
    expect((await PDFDocument.load(fs.readFileSync(curPath))).getPageCount()).toBe(3);

    // full-text search over the current version's text layer (sample-3p says "Bravo one")
    await page.getByLabel("Cari di Pustaka").fill("Bravo one");
    await expect(page.getByText(/1 dari 1 dokumen cocok/)).toBeVisible();
    expectNoErrors(errors);
  });

  test("F28-E2 trash, restore, permanent delete and empty trash", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/library");
    await upload(page, [PDF2, PDF3]);
    await expect(page.getByText("sample-2p.pdf", { exact: true })).toBeVisible();
    await expect(page.getByText("sample-3p.pdf", { exact: true })).toBeVisible();

    // move to trash
    await page.getByRole("button", { name: "Buang sample-2p.pdf ke sampah" }).click();
    await expect(page.getByText("sample-2p.pdf", { exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Sampah (1)" }).click();
    await expect(page.getByText("sample-2p.pdf", { exact: true })).toBeVisible();

    // restore
    await page.getByRole("button", { name: "Pulihkan sample-2p.pdf" }).click();
    await expect(page.getByText("sample-2p.pdf", { exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Semua (2)" }).click();
    await expect(page.getByText("sample-2p.pdf", { exact: true })).toBeVisible();

    // trash again and delete permanently
    await page.getByRole("button", { name: "Buang sample-2p.pdf ke sampah" }).click();
    await page.getByRole("button", { name: "Sampah (1)" }).click();
    await page.getByRole("button", { name: "Hapus permanen sample-2p.pdf" }).click();
    await expect(page.getByText("Sampah kosong.")).toBeVisible();

    // empty the rest
    await page.getByRole("button", { name: "Semua (1)" }).click();
    await page.getByRole("button", { name: "Buang sample-3p.pdf ke sampah" }).click();
    await page.getByRole("button", { name: "Sampah (1)" }).click();
    await page.getByRole("button", { name: "Kosongkan sampah" }).click();
    await expect(page.getByText("Pustaka masih kosong.")).toBeVisible();
    expectNoErrors(errors);
  });
});
