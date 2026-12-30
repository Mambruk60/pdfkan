import { test, expect, type Page } from "@playwright/test";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";
const SIG_WHITE = "replica/testdata/signature-white.png";

async function drawSignature(page: Page): Promise<void> {
  const pad = page.locator('canvas[aria-label="Area gambar tanda tangan"]');
  await pad.scrollIntoViewIfNeeded();
  const box = (await pad.boundingBox())!;
  // Keep the stroke near the top of the canvas: the fixed bottom action bar
  // overlaps the lower part of the canvas after scrollIntoViewIfNeeded().
  await page.mouse.move(box.x + 30, box.y + 12);
  await page.mouse.down();
  await page.mouse.move(box.x + 140, box.y + 8, { steps: 6 });
  await page.mouse.move(box.x + 260, box.y + 16, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByText("Tanda tangan aktif")).toBeVisible();
}

test.describe("F06 Signature", () => {
  test("F06-H1 draws, places and saves a signature", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/signature");
    await upload(page, [PDF2]);
    await expect(page.getByText("HALAMAN 1 DARI 2")).toBeVisible();

    await drawSignature(page);

    await page.getByTestId("sig-preview").click({ position: { x: 120, y: 140 } });
    await expect(page.getByRole("button", { name: /Tanda tangan di halaman 1/ })).toBeVisible();
    await page.getByRole("button", { name: "Tandatangani & simpan" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    expectNoErrors(errors);
  });

  test("F06-E1 drags and nudges a placement, then deletes it", async ({ page }) => {
    await page.goto("/#/signature");
    await upload(page, [PDF2]);
    await expect(page.getByText("HALAMAN 1 DARI 2")).toBeVisible();
    await drawSignature(page);

    const preview = page.getByTestId("sig-preview");
    await preview.click({ position: { x: 120, y: 140 } });
    let mark = page.getByRole("button", { name: "Tanda tangan di halaman 1 (terpilih)" });
    await mark.scrollIntoViewIfNeeded();
    const before = await mark.evaluate((el) => ({
      left: parseFloat((el as HTMLElement).style.left),
      top: parseFloat((el as HTMLElement).style.top),
    }));

    const box = (await mark.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 50, { steps: 6 });
    await page.mouse.up();
    const dragged = await mark.evaluate((el) => ({
      left: parseFloat((el as HTMLElement).style.left),
      top: parseFloat((el as HTMLElement).style.top),
    }));
    expect(dragged.left).toBeGreaterThan(before.left + 3);
    expect(dragged.top).toBeGreaterThan(before.top + 2);

    await mark.focus();
    await page.keyboard.press("ArrowRight");
    const nudged = await mark.evaluate((el) => parseFloat((el as HTMLElement).style.left));
    expect(nudged).toBeGreaterThan(dragged.left);

    await page.keyboard.press("Delete");
    await expect(page.getByRole("button", { name: /Tanda tangan di halaman 1/ })).toHaveCount(0);
  });

  test("F06-E2 uploads ink on white paper and crops the background away", async ({ page }) => {
    await page.goto("/#/signature");
    await upload(page, [PDF2]);
    await expect(page.getByText("HALAMAN 1 DARI 2")).toBeVisible();
    await page.getByRole("radio", { name: /Unggah/ }).click();
    await upload(page, [SIG_WHITE]);
    await expect(page.getByText("Tanda tangan aktif")).toBeVisible();

    const info = await page.getByAltText("Pratinjau tanda tangan aktif").evaluate(async (el) => {
      const img = el as HTMLImageElement;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const corner = ctx.getImageData(0, 0, 1, 1).data;
      return { w: img.naturalWidth, h: img.naturalHeight, alpha: corner[3] };
    });
    // Original fixture is 320x140 with wide white margins around the ink.
    expect(info.w).toBeLessThan(320);
    expect(info.h).toBeLessThan(140);
    expect(info.alpha).toBe(0);
  });
});
