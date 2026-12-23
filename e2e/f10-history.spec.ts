import { test, expect } from "@playwright/test";
import { upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F10 History / Activity", () => {
  test("F10-H1 a result lands in Aktivitas and can be re-downloaded and deleted", async ({ page }) => {
    await page.goto("/#/merge");
    await upload(page, [PDF2]);
    await page.getByRole("main").getByRole("button", { name: "Gabung PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();

    await page.getByRole("link", { name: "Aktivitas" }).click();
    await expect(page.getByRole("heading", { name: "Aktivitas." })).toBeVisible();
    await expect(page.getByText("merged.pdf").first()).toBeVisible();

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh ulang" }).first().click();
    expect((await dl).suggestedFilename()).toBe("merged.pdf");

    await page.getByRole("button", { name: "Hapus merged.pdf dari riwayat" }).first().click();
    await expect(page.getByText("merged.pdf")).toHaveCount(0);
  });

  test("F10-E2 empty activity shows the empty state", async ({ page }) => {
    await page.goto("/#/activity");
    await expect(page.getByText("Belum ada berkas.")).toBeVisible();
  });
});
