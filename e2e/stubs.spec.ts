import { test, expect } from "@playwright/test";

test("unknown route shows a not-found page", async ({ page }) => {
  await page.goto("/#/does-not-exist");
  await expect(page.getByRole("heading", { name: "Page not found." })).toBeVisible();
});
