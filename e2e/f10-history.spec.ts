import { test, expect } from "@playwright/test";
import { upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F10 History / Activity", () => {
  test("F10-H1 a result lands in Activity and can be re-downloaded and deleted", async ({ page }) => {
    await page.goto("/#/merge");
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Merge PDFs" }).click();
    await expect(page.getByText("Ready to save")).toBeVisible();

    await page.getByRole("button", { name: "Open activity" }).click();
    const panel = page.getByRole("complementary", { name: "Activity" });
    await expect(panel).toBeVisible();
    await expect(panel.getByText("merged.pdf")).toBeVisible();

    const dl = page.waitForEvent("download");
    await panel.getByRole("button", { name: "Redownload" }).click();
    expect((await dl).suggestedFilename()).toBe("merged.pdf");

    await panel.getByRole("button", { name: "Delete merged.pdf from history" }).click();
    await expect(panel.getByText("No recent files")).toBeVisible();
  });

  test("F10-E2 empty activity shows the empty state", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open activity" }).click();
    await expect(page.getByText("No recent files")).toBeVisible();
  });
});
