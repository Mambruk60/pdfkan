import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF3 = "replica/testdata/sample-3p.pdf";

test.describe("F05 Split PDF", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/#/split");
    await upload(page, [PDF3]);
    await expect(page.getByRole("button", { name: "Page 3" })).toBeVisible();
  });

  test("F05-H1 extracts all pages into one document", async ({ page }) => {
    const errors = monitor(page);
    await page.getByRole("button", { name: /Extract 3 pages/ }).click();
    await expect(page.getByText("Ready to save")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-3p-split.pdf");
    expectNoErrors(errors);
  });

  test("F05-E1 range selection applies", async ({ page }) => {
    await page.getByLabel("Range selection").fill("1-2");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Page 3" })).toHaveAttribute("aria-pressed", "false");
  });

  test("F05-E2 an invalid range gives feedback", async ({ page }) => {
    await page.getByLabel("Range selection").fill("abc");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText(/range/i).filter({ hasText: /not|invalid/i })).toBeVisible();
  });

  test("F05-E3 separate files produce a ZIP", async ({ page }) => {
    await page.getByRole("radio", { name: /separate files/i }).click();
    await page.getByRole("button", { name: /Extract 3 pages/ }).click();
    await expect(page.getByText("Ready to save")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-3p-split.zip");
  });

  test("F05-E4 clearing selection disables the action", async ({ page }) => {
    await page.getByRole("button", { name: "Clear", exact: true }).click();
    await expect(page.getByRole("button", { name: /Extract/ })).toBeDisabled();
  });

  test("F05-E5 deselecting a page updates the count", async ({ page }) => {
    await page.getByRole("button", { name: "Page 2" }).click();
    await expect(page.getByText("2 of 3 selected")).toBeVisible();
    await expect(page.getByRole("button", { name: /Extract 2 pages/ })).toBeEnabled();
  });
});
