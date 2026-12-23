import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

test.describe("F18 Repair", () => {
  test("F18-H1 rebuilds a healthy PDF", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/repair");
    await upload(page, ["replica/testdata/sample-2p.pdf"]);
    await page.getByRole("main").getByRole("button", { name: "Perbaiki PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    expectNoErrors(errors);
  });

  test("F18-E1 repairs a file with a broken cross-reference table", async ({ page }) => {
    await page.goto("/#/repair");
    await upload(page, ["replica/testdata/corrupt.pdf"]);
    await page.getByRole("main").getByRole("button", { name: "Perbaiki PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
  });
});
