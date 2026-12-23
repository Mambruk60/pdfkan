import { test, expect } from "@playwright/test";
import { expectA11y, expectNoErrors, monitor } from "./helpers";

test.describe("Home dashboard", () => {
  test("HM-H1 search filters the tool grid", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/");
    await page.getByLabel("Search tools").fill("merge");
    await expect(page.getByRole("link", { name: /Merge PDF/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Split PDF/ })).toHaveCount(0);
    expectNoErrors(errors);
  });

  test("HM-E1 no results offers a reset", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Search tools").fill("zzz");
    await expect(page.getByRole("heading", { name: "No tools matched." })).toBeVisible();
    await page.getByRole("button", { name: "Reset dashboard" }).click();
    await expect(page.getByRole("link", { name: /Merge PDF/ })).toBeVisible();
  });

  test("HM-E2 category filter shows only that category", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "SECURE" }).click();
    await expect(page.getByRole("link", { name: /Protect PDF/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Merge PDF/ })).toHaveCount(0);
  });

  test("HM-A1 home has no accessibility violations", async ({ page }) => {
    await page.goto("/");
    await expectA11y(page);
  });
});
