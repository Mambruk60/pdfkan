import { test, expect } from "@playwright/test";
import { expectA11y, expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F27 Print & history search", () => {
  test("F27-H1 prints a PDF result through a hidden frame", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/merge");
    await upload(page, [PDF2]);
    await expect(page.getByText("1 berkas")).toBeVisible();
    await page.getByRole("main").getByRole("button", { name: "Gabung PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();

    await page.getByRole("button", { name: "Cetak" }).click();
    const frame = page.locator('iframe[data-print-frame="true"]');
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute("src", /^blob:/);
    expectNoErrors(errors);
  });

  test("F27-E1 search covers file names, tools and text inside results", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = monitor(page);

    // 1) a PDF result: merged.pdf keeps the "Alpha document" text layer
    await page.goto("/#/merge");
    await upload(page, [PDF2]);
    await expect(page.getByText("1 berkas")).toBeVisible();
    await page.getByRole("main").getByRole("button", { name: "Gabung PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();

    // 2) a text result: extracted.txt contains "Alpha document"
    await page.goto("/#/pdf-to-text");
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Ekstrak teks" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();

    await page.goto("/#/activity");
    await expect(page.getByText("merged.pdf").first()).toBeVisible();
    await expect(page.getByText("extracted.txt").first()).toBeVisible();

    const search = page.getByLabel("Cari di riwayat");
    await search.fill("alpha document");
    await expect(page.getByText(/2 dari 2 berkas cocok/)).toBeVisible();
    await expect(page.getByText("merged.pdf").first()).toBeVisible();
    await expect(page.getByText("extracted.txt").first()).toBeVisible();
    await expectA11y(page);

    await search.fill("gabung");
    await expect(page.getByText(/1 dari 2 berkas cocok/)).toBeVisible();
    await expect(page.getByText("merged.pdf").first()).toBeVisible();
    await expect(page.getByText("extracted.txt")).toHaveCount(0);

    await search.fill("zzzz-tidak-ada");
    await expect(page.getByText("Tidak ada yang cocok.")).toBeVisible();

    await search.fill("");
    await page.getByRole("button", { name: "Hapus merged.pdf dari riwayat" }).click();
    await expect(page.getByText("merged.pdf")).toHaveCount(0);
    await search.fill("alpha document");
    await expect(page.getByText(/1 dari 1 berkas cocok/)).toBeVisible();
    await expect(page.getByText("extracted.txt")).toBeVisible();
    expectNoErrors(errors);
  });
});
