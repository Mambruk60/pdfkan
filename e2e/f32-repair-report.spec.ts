import { test, expect } from "@playwright/test";
import { expectA11y, expectNoErrors, monitor, upload } from "./helpers";

test.describe("F32 Repair inspection report", () => {
  test("F32-H1 a healthy PDF passes every check", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/repair");
    await upload(page, ["replica/testdata/sample-2p.pdf"]);
    await expect(page.getByRole("region", { name: "Pemeriksaan berkas" })).toBeVisible();
    await expect(page.getByText("Versi 1.4")).toBeVisible();
    await expect(page.getByText("Penanda %%EOF ada")).toBeVisible();
    await expect(page.getByText(/objek terdaftar dengan benar/)).toBeVisible();
    await expect(page.getByText("Terbaca: 2 halaman")).toBeVisible();
    await expect(page.getByText("Tidak terkunci")).toBeVisible();
    await expect(page.getByText(/qpdf tidak menemukan kesalahan/)).toBeVisible();
    await expectA11y(page);
    expectNoErrors(errors);
  });

  test("F32-E1 a broken xref table is named in the report and repair still works", async ({ page }) => {
    await page.goto("/#/repair");
    await upload(page, ["replica/testdata/corrupt.pdf"]);
    await expect(page.getByText(/Tabel xref rusak: \d+ dari \d+ entri tidak menunjuk ke objek/)).toBeVisible();
    await expect(page.getByText(/qpdf: unable to find \/Root dictionary/)).toBeVisible();
    await page.getByRole("main").getByRole("button", { name: "Perbaiki PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
  });
});
