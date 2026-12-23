import { test, expect } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F02 Compress PDF", () => {
  test("F02-H1 compresses and downloads", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/compress");
    await upload(page, [PDF2]);
    await page.getByRole("main").getByRole("button", { name: "Kompres PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText(/% lebih kecil|sudah rapat/)).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("compressed.pdf");
    expectNoErrors(errors);
  });

  test("F02-E1 the Smallest tier produces a result", async ({ page }) => {
    await page.goto("/#/compress");
    await upload(page, [PDF2]);
    await page.getByRole("radio", { name: /Paling kecil/ }).click();
    await page.getByRole("main").getByRole("button", { name: "Kompres PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText(/% lebih kecil|sudah rapat/)).toBeVisible();
  });

  test("F02-N1 a non-PDF input reports an error", async ({ page }) => {
    await page.goto("/#/compress");
    await upload(page, ["replica/testdata/test-image.png"]);
    await page.getByRole("main").getByRole("button", { name: "Kompres PDF", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText("Siap disimpan")).toHaveCount(0);
  });
});
