import { test, expect } from "@playwright/test";
import { expectA11y } from "./helpers";

test.describe("F11 Settings", () => {
  test("F11-H1 theme choice persists after reload", async ({ page }) => {
    await page.goto("/#/settings");
    await page.getByRole("radio", { name: "Gelap" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("F11-E1 history limit persists after reload", async ({ page }) => {
    await page.goto("/#/settings");
    await page.getByLabel("Batas riwayat").selectOption("20");
    await page.reload();
    await expect(page.getByLabel("Batas riwayat")).toHaveValue("20");
  });

  test("F11-E2 restore defaults resets settings", async ({ page }) => {
    await page.goto("/#/settings");
    await page.getByLabel("Batas riwayat").selectOption("50");
    await page.getByRole("button", { name: "Kembalikan" }).click();
    await expect(page.getByLabel("Batas riwayat")).toHaveValue("10");
  });

  test("F11-A1 settings has no accessibility violations", async ({ page }) => {
    await page.goto("/#/settings");
    await expectA11y(page);
  });
});
