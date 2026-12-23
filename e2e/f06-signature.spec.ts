import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F06 Signature", () => {
  test("F06-H1 draws, places and saves a signature", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/signature");
    await upload(page, [PDF2]);
    await expect(page.getByText("PAGE 1 OF 2")).toBeVisible();

    const pad = page.locator('canvas[aria-label="Draw your signature"]');
    await pad.scrollIntoViewIfNeeded();
    const box = (await pad.boundingBox())!;
    // Keep the stroke near the top of the canvas: the fixed bottom action bar
    // overlaps the lower part of the canvas after scrollIntoViewIfNeeded().
    await page.mouse.move(box.x + 30, box.y + 12);
    await page.mouse.down();
    await page.mouse.move(box.x + 140, box.y + 8, { steps: 6 });
    await page.mouse.move(box.x + 260, box.y + 16, { steps: 6 });
    await page.mouse.up();
    await expect(page.getByText("Current signature")).toBeVisible();

    await page.getByRole("button", { name: /Page preview/ }).click({ position: { x: 120, y: 140 } });
    await page.getByRole("button", { name: "Sign & save" }).click();
    await expect(page.getByText("Ready to save")).toBeVisible();
    expectNoErrors(errors);
  });
});
