import { test, expect, type Page } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

async function makeLocked(page: Page, password: string): Promise<string> {
  await page.goto("/#/protect");
  await upload(page, [PDF2]);
  await page.getByLabel("New password").fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Encrypt & save" }).click();
  await expect(page.getByText("Ready to save")).toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  const path = test.info().outputPath("locked.pdf");
  await (await dl).saveAs(path);
  return path;
}

test.describe("F03 Protect / F04 Unlock", () => {
  test("F03-H1 protects a PDF, F04-H1 unlocks it again", async ({ page }) => {
    const errors = monitor(page);
    const locked = await makeLocked(page, "secret123");

    await page.goto("/#/unlock");
    await upload(page, [locked]);
    await page.getByLabel("Document password").fill("secret123");
    await page.getByRole("main").getByRole("button", { name: "Unlock PDF" }).click();
    await expect(page.getByText("Ready to save")).toBeVisible();
    expectNoErrors(errors);
  });

  test("F04-N1 a wrong password is named", async ({ page }) => {
    const locked = await makeLocked(page, "secret123");
    await page.goto("/#/unlock");
    await upload(page, [locked]);
    await page.getByLabel("Document password").fill("nope");
    await page.getByRole("main").getByRole("button", { name: "Unlock PDF" }).click();
    await expect(page.getByRole("alert").first()).toContainText(/wrong password/i);
    await expect(page.getByText("Ready to save")).toHaveCount(0);
  });

  test("F03-E1 mismatched passwords keep the action disabled", async ({ page }) => {
    await page.goto("/#/protect");
    await upload(page, [PDF2]);
    await page.getByLabel("New password").fill("one");
    await page.getByLabel("Confirm password").fill("two");
    await expect(page.getByRole("button", { name: "Encrypt & save" })).toBeDisabled();
  });
});
