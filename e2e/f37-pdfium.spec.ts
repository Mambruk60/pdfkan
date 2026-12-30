import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F37 PDFium engine", () => {
  test("F37-H1 extracts text with the PDFium engine", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = monitor(page);
    await page.goto("/#/pdf-to-text");
    await upload(page, [PDF2]);
    await page.getByRole("radio", { name: /^PDFium/ }).click();
    await page.getByRole("button", { name: "Ekstrak teks" }).click();
    await expect(page.locator("pre")).toContainText("Alpha document", { timeout: 30_000 });
    await expect(page.locator("pre")).toContainText("Alpha second page");
    expectNoErrors(errors);
  });

  test("F37-E1 the automatic engine keeps its default and offers PDFium", async ({ page }) => {
    await page.goto("/#/pdf-to-text");
    await upload(page, [PDF2]);
    await expect(page.getByRole("radio", { name: /Otomatis/ })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("radio", { name: /^PDFium/ }).click();
    await expect(page.getByRole("radio", { name: /^PDFium/ })).toHaveAttribute("aria-checked", "true");
  });
});
