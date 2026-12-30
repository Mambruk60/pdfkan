import { test, expect, type Page } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

async function makeLocked(page: Page, password: string): Promise<string> {
  await page.goto("/#/protect");
  await upload(page, [PDF2]);
  await page.getByLabel("Kata sandi baru").fill(password);
  await page.getByLabel("Konfirmasi kata sandi").fill(password);
  await page.getByRole("button", { name: "Enkripsi & simpan" }).click();
  await expect(page.getByText("Siap disimpan")).toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh" }).click();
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
    await page.getByLabel("Kata sandi dokumen").fill("secret123");
    await page.getByRole("main").getByRole("button", { name: "Buka kunci PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    expectNoErrors(errors);
  });

  test("F04-N1 a wrong password is named", async ({ page }) => {
    const locked = await makeLocked(page, "secret123");
    await page.goto("/#/unlock");
    await upload(page, [locked]);
    await page.getByLabel("Kata sandi dokumen").fill("nope");
    await page.getByRole("main").getByRole("button", { name: "Buka kunci PDF" }).click();
    await expect(page.getByRole("alert").first()).toContainText(/kata sandi salah/i);
    await expect(page.getByText("Siap disimpan")).toHaveCount(0);
  });

  test("F04-E2 action enables only after typing the document password", async ({ page }) => {
    const locked = await makeLocked(page, "secret123");
    await page.goto("/#/unlock");
    await upload(page, [locked]);
    const action = page.getByRole("main").getByRole("button", { name: "Buka kunci PDF" });
    await expect(action).toBeDisabled();
    await page.getByLabel("Kata sandi dokumen").fill("secret123");
    await expect(action).toBeEnabled();
  });

  test("F03-E1 mismatched passwords keep the action disabled", async ({ page }) => {
    await page.goto("/#/protect");
    await upload(page, [PDF2]);
    await page.getByLabel("Kata sandi baru").fill("one");
    await page.getByLabel("Konfirmasi kata sandi").fill("two");
    await expect(page.getByRole("button", { name: "Enkripsi & simpan" })).toBeDisabled();
  });
});
