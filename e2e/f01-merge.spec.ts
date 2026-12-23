import { test, expect } from "@playwright/test";
import { expectA11y, expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";
const PDF3 = "replica/testdata/sample-3p.pdf";

test.describe("F01 Merge PDFs", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/#/merge");
  });

  test("F01-H1 merges two PDFs and downloads the result", async ({ page }) => {
    const errors = monitor(page);
    await upload(page, [PDF2, PDF3]);
    await expect(page.getByText("2 files · 5 pages")).toBeVisible();
    await page.getByRole("button", { name: "Merge PDFs" }).click();
    await expect(page.getByText("Ready to save")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download" }).click();
    expect((await dl).suggestedFilename()).toBe("merged.pdf");
    expectNoErrors(errors);
  });

  test("F01-E1 empty input keeps the action disabled", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Merge PDFs" })).toBeDisabled();
  });

  test("F01-E2 a single file merges", async ({ page }) => {
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Merge PDFs" }).click();
    await expect(page.getByText("Ready to save")).toBeVisible();
  });

  test("F01-E3 reorder changes the file list order", async ({ page }) => {
    await upload(page, [PDF2, PDF3]);
    const cards = page.locator("main").getByText(/sample-\dp\.pdf/);
    await expect(cards.nth(0)).toHaveText("sample-2p.pdf");
    await page.getByRole("button", { name: "Move sample-3p.pdf up" }).click();
    await expect(cards.nth(0)).toHaveText("sample-3p.pdf");
  });

  test("F01-E4 remove drops one file", async ({ page }) => {
    await upload(page, [PDF2, PDF3]);
    await page.getByRole("button", { name: "Remove sample-2p.pdf" }).click();
    await expect(page.getByText("1 file · 3 pages")).toBeVisible();
  });

  test("F01-E5 double click produces one result", async ({ page }) => {
    await upload(page, [PDF2]);
    const merge = page.getByRole("button", { name: "Merge PDFs" });
    // fire two clicks back-to-back in the page, bypassing actionability waits
    await merge.evaluate((el) => {
      (el as HTMLButtonElement).click();
      (el as HTMLButtonElement).click();
    });
    await expect(page.getByText("Ready to save")).toHaveCount(1);
  });

  test("F01-E7 a non-PDF file is rejected without crashing", async ({ page }) => {
    const errors = monitor(page);
    await upload(page, [PDF2, "replica/testdata/test-image.png"]);
    await expect(page.getByText("1 file · 2 pages")).toBeVisible();
    expectNoErrors(errors);
  });

  test("F01-E9 works at 390px mobile width", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await upload(page, [PDF2]);
    await expect(page.getByRole("button", { name: "Merge PDFs" })).toBeVisible();
  });

  test("F01-K1 keyboard opens a tool from home", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Merge PDF/ }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/merge/);
  });

  test("F01-A1 merge screen has no accessibility violations", async ({ page }) => {
    await upload(page, [PDF2]);
    await expectA11y(page);
  });
});
