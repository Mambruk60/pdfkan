import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

async function makeHeavyImage(page: Page): Promise<string> {
  await page.goto("/");
  const dataUrl = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 1600;
    const ctx = c.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 1200, 1600);
    grad.addColorStop(0, "#0b3d91");
    grad.addColorStop(0.5, "#e63946");
    grad.addColorStop(1, "#f4a261");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 1600);
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `hsl(${Math.floor(rand() * 360)}, ${50 + Math.floor(rand() * 50)}%, ${30 + Math.floor(rand() * 50)}%)`;
      ctx.fillRect(rand() * 1200, rand() * 1600, 16 + rand() * 130, 16 + rand() * 130);
    }
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.05 + rand() * 0.3})`;
      ctx.fillRect(rand() * 1200, rand() * 1600, 2, 2);
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px sans-serif";
    ctx.fillText("HEAVY TEST PAGE", 80, 140);
    return c.toDataURL("image/jpeg", 0.95);
  });
  const path = test.info().outputPath("heavy-image.jpg");
  fs.writeFileSync(path, Buffer.from(dataUrl.split(",")[1], "base64"));
  return path;
}

test.describe("F21 Compress PDF to a target size", () => {
  test("presets 200/500/900 KB and custom input select a target", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/compress");
    await upload(page, [PDF2]);
    await page.getByRole("radio", { name: /Target ukuran/ }).click();
    await expect(page.getByLabel("Ukuran target (KB)")).toHaveValue("500");
    await page.getByRole("button", { name: "200 KB", exact: true }).click();
    await expect(page.getByLabel("Ukuran target (KB)")).toHaveValue("200");
    await expect(page.getByRole("button", { name: "200 KB", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "900 KB", exact: true }).click();
    await expect(page.getByLabel("Ukuran target (KB)")).toHaveValue("900");
    await page.getByLabel("Ukuran target (KB)").fill("350");
    await expect(page.getByRole("button", { name: "500 KB", exact: true })).toHaveAttribute("aria-pressed", "false");

    await page.getByRole("button", { name: "200 KB", exact: true }).click();
    await page.getByRole("main").getByRole("button", { name: "Kompres PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText(/Berkas sudah di bawah target/)).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("already-small.pdf");
    await (await dl).saveAs(path);
    expect(fs.statSync(path).size).toBe(fs.statSync(PDF2).size);
    expectNoErrors(errors);
  });

  test("hits a 900 KB target on a heavy PDF and reports an impossible target", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = monitor(page);
    const image = await makeHeavyImage(page);

    await page.goto("/#/image-to-pdf");
    await page.locator('input[type="file"]').first().setInputFiles([image, image, image, image]);
    await expect(page.getByText("4 gambar")).toBeVisible();
    await page.getByRole("button", { name: "Buat PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dlHeavy = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const heavyPath = test.info().outputPath("heavy.pdf");
    await (await dlHeavy).saveAs(heavyPath);
    const heavySize = fs.statSync(heavyPath).size;
    expect(heavySize).toBeGreaterThan(900 * 1024);

    await page.goto("/#/compress");
    await upload(page, [heavyPath]);
    await page.getByRole("radio", { name: /Target ukuran/ }).click();
    await page.getByRole("button", { name: "900 KB", exact: true }).click();
    await page.getByRole("main").getByRole("button", { name: "Kompres PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 120_000 });
    await expect(page.getByText(/Target tercapai/)).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const targetPath = test.info().outputPath("compressed-900.pdf");
    await (await dl).saveAs(targetPath);
    const compressedSize = fs.statSync(targetPath).size;
    expect(compressedSize).toBeLessThanOrEqual(900 * 1024);
    expect(compressedSize).toBeLessThan(heavySize);

    await page.getByRole("button", { name: "Mulai sesi baru" }).click();
    await upload(page, [heavyPath]);
    await page.getByRole("radio", { name: /Target ukuran/ }).click();
    await page.getByLabel("Ukuran target (KB)").fill("5");
    await page.getByRole("main").getByRole("button", { name: "Kompres PDF", exact: true }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 120_000 });
    await expect(page.getByText(/Target belum tercapai/)).toBeVisible();
    const dl2 = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const floorPath = test.info().outputPath("compressed-floor.pdf");
    await (await dl2).saveAs(floorPath);
    const floorSize = fs.statSync(floorPath).size;
    expect(floorSize).toBeLessThan(heavySize);
    expect(floorSize).toBeGreaterThan(5 * 1024);
    expectNoErrors(errors);
  });
});
