import { test, expect } from "@playwright/test";
import { expectA11y, expectNoErrors, monitor } from "./helpers";

test.describe("Home dashboard", () => {
  test("HM-H1 search filters the tool directory", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/");
    await page.getByRole("main").getByLabel("Cari alat").fill("gabung");
    await expect(page.getByRole("main").getByRole("link", { name: /Gabung PDF/ })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: /Pisah PDF/ })).toHaveCount(0);
    expectNoErrors(errors);
  });

  test("HM-E1 no results offers a reset", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("main").getByLabel("Cari alat").fill("zzz");
    await expect(page.getByRole("heading", { name: "Tidak ada alat yang cocok." })).toBeVisible();
    await page.getByRole("button", { name: "Atur ulang" }).click();
    await expect(page.getByRole("main").getByRole("link", { name: /Gabung PDF/ })).toBeVisible();
  });

  test("HM-E2 category filter shows only that category", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("main").getByRole("button", { name: "AMAN" }).click();
    await expect(page.getByRole("main").getByRole("link", { name: /Kunci PDF/ })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: /Gabung PDF/ })).toHaveCount(0);
  });

  test("HM-A1 home has no accessibility violations", async ({ page }) => {
    await page.goto("/");
    await expectA11y(page);
  });
});
