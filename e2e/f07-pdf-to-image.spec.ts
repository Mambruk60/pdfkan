import { test, expect } from "@playwright/test";
import { monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F07 PDF to Image", () => {
  test("F07-H1 exports a ZIP at default settings", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/pdf-to-image");
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Convert to images" }).click();
    await expect(page.getByText("Ready to save")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download" }).click();
    expect((await dl).suggestedFilename()).toBe("images.zip");
    expect(errors.filter((e) => !e.includes("net::"))).toEqual([]);
  });
});
