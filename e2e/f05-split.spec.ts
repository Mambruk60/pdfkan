import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF3 = "replica/testdata/sample-3p.pdf";

test.describe("F05 Split PDF", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/#/split");
    await upload(page, [PDF3]);
    await expect(page.getByRole("button", { name: "Halaman 3" })).toBeVisible();
  });

  test("F05-H1 extracts all pages into one document", async ({ page }) => {
    const errors = monitor(page);
    await page.getByRole("button", { name: /Ekstrak 3 halaman/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-3p-split.pdf");
    expectNoErrors(errors);
  });

  test("F05-E1 range selection applies", async ({ page }) => {
    await page.getByLabel("Rentang halaman").fill("1-2");
    await page.getByRole("button", { name: "Terapkan" }).click();
    await expect(page.getByRole("button", { name: "Halaman 1" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Halaman 3" })).toHaveAttribute("aria-pressed", "false");
  });

  test("F05-E2 an invalid range gives feedback", async ({ page }) => {
    await page.getByLabel("Rentang halaman").fill("abc");
    await page.getByRole("button", { name: "Terapkan" }).click();
    await expect(page.getByText(/tidak valid/i)).toBeVisible();
  });

  test("F05-E3 separate files produce a ZIP", async ({ page }) => {
    await page.getByRole("radio", { name: /berkas terpisah/i }).click();
    await page.getByRole("button", { name: /Ekstrak 3 halaman/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-3p-split.zip");
  });

  test("F05-E4 clearing selection disables the action", async ({ page }) => {
    await page.getByRole("button", { name: "Bersihkan", exact: true }).click();
    await expect(page.getByRole("button", { name: /Ekstrak/ })).toBeDisabled();
  });

  test("F05-E5 deselecting a page updates the count", async ({ page }) => {
    await page.getByRole("button", { name: "Halaman 2" }).click();
    await expect(page.getByText("2 dari 3 dipilih")).toBeVisible();
    await expect(page.getByRole("button", { name: /Ekstrak 2 halaman/ })).toBeEnabled();
  });
});
