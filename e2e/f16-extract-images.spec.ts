import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

test.describe("F16 Extract Images", () => {
  test("F16-H1 extracts the embedded image", async ({ page }) => {
    const errors = monitor(page);
    // build a PDF that contains an image, with the app itself
    await page.goto("/#/image-to-pdf");
    await upload(page, ["replica/testdata/test-image.png"]);
    await page.getByRole("button", { name: "Generate PDF" }).click();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download" }).click();
    const file = test.info().outputPath("with-image.pdf");
    await (await dl).saveAs(file);

    await page.goto("/#/extract-images");
    await upload(page, [file]);
    await page.getByRole("main").getByRole("button", { name: "Extract images" }).click();
    await expect(page.getByText(/image.* found/)).toBeVisible();
    await expect(page.getByText("Ready to save")).toBeVisible();
    expectNoErrors(errors);
  });
});
