import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

test.describe("F09 Image to PDF", () => {
  test("F09-H1 converts a PNG into a PDF", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/image-to-pdf");
    await upload(page, ["replica/testdata/test-image.png"]);
    await expect(page.getByText("1 images")).toBeVisible();
    await page.getByRole("button", { name: "Generate PDF" }).click();
    await expect(page.getByText("Ready to save")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download" }).click();
    expect((await dl).suggestedFilename()).toBe("images-to-pdf.pdf");
    expectNoErrors(errors);
  });
});
