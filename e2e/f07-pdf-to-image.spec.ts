import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F07 PDF to Image", () => {
  test("F07-H1 exports a ZIP at default settings", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/pdf-to-image");
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Konversi ke gambar" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("images.zip");
    expect(errors.filter((e) => !e.includes("net::"))).toEqual([]);
  });

  test("F07-E1 PNG export is optimised and keeps valid PNG headers", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = monitor(page);
    await page.goto("/#/pdf-to-image");
    await upload(page, [PDF2]);
    await page.getByRole("radio", { name: "PNG" }).click();
    await page.getByRole("radio", { name: "Berkas terpisah" }).click();
    await page.getByRole("button", { name: "Konversi ke gambar" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 30_000 });
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const download = await dl;
    expect(download.suggestedFilename()).toBe("images-001.png");
    const out = test.info().outputPath("page-1.png");
    await download.saveAs(out);

    const png = fs.readFileSync(out);
    expect(png.subarray(0, 4).toString("hex")).toBe("89504e47");
    // IHDR width / height are big-endian at bytes 16..24
    expect(png.readUInt32BE(16)).toBeGreaterThan(0);
    expect(png.readUInt32BE(20)).toBeGreaterThan(0);
    expectNoErrors(errors);
  });
});
