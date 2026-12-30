import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";
const PDF3 = "replica/testdata/sample-3p.pdf";

test.describe("F23 Compare PDF", () => {
  test("shows changed and added pages with line diffs and a report download", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/compare-pdf");
    await upload(page, [PDF2]);
    await upload(page, [PDF3]);
    await page.getByRole("button", { name: "Bandingkan PDF" }).click();
    await expect(page.getByText("3 halaman berbeda")).toBeVisible();
    await expect(page.getByText("Halaman 1")).toBeVisible();
    await expect(page.getByText("Halaman 3")).toBeVisible();
    await expect(page.getByText("Hanya di PDF kedua")).toBeVisible();
    await expect(page.getByText("Bravo one", { exact: false })).toBeVisible();
    await expect(page.getByText("Alpha document", { exact: false })).toBeVisible();

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: /Unduh laporan/ }).click();
    const download = await dl;
    expect(download.suggestedFilename()).toBe("perbandingan.txt");
    const path = test.info().outputPath("perbandingan.txt");
    await download.saveAs(path);
    const report = fs.readFileSync(path, "utf8");
    expect(report).toContain("Laporan Perbandingan PDF");
    expect(report).toContain("- Page 1: Alpha document");
    expect(report).toContain("+ Page 1: Bravo one");
    expect(report).toContain("HANYA DI PDF KEDUA");
    expectNoErrors(errors);
  });

  test("identical PDFs are reported as identical", async ({ page }) => {
    await page.goto("/#/compare-pdf");
    await upload(page, [PDF2]);
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Bandingkan PDF" }).click();
    await expect(page.getByText("Kedua PDF identik secara teks (2 halaman).")).toBeVisible();
    await expect(page.getByText(/halaman berbeda/)).toHaveCount(0);
    await page.getByRole("button", { name: "Mulai sesi baru" }).click();
    await expect(page.getByText("Pilih PDF pertama")).toBeVisible();
    await expect(page.getByText("Pilih PDF kedua")).toBeVisible();
  });
});
