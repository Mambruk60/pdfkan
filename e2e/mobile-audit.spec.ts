import { test, expect, type Page } from "@playwright/test";
import { monitor } from "./helpers";

const WIDTHS = [320, 360, 375, 390, 412, 430];

async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return Math.max(doc.scrollWidth, document.body.scrollWidth) > doc.clientWidth + 1;
  });
}

async function openDrawer(page: Page) {
  await page.getByRole("button", { name: "Buka menu" }).click();
  const dialog = page.getByRole("dialog", { name: "Menu navigasi" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe("mobile UI audit", () => {
  for (const width of WIDTHS) {
    test(`home at ${width}px: no overflow, full descriptions, corrected copy`, async ({ page }) => {
      const errors = monitor(page);
      await page.setViewportSize({ width, height: 720 });
      await page.goto("/#/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      expect(await hasHorizontalOverflow(page), `horizontal overflow at ${width}px`).toBe(false);

      // Kicker: renders as MESIN PDF PRIVAT (no typo) via uppercase styling.
      const kicker = page.getByText(/mesin pdf privat/i).first();
      await expect(kicker).toBeVisible();
      const kickerStyle = await kicker.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { transform: cs.textTransform, text: el.textContent?.trim() };
      });
      expect(kickerStyle.transform).toBe("uppercase");
      expect(kickerStyle.text).toBe("Mesin PDF privat");

      // Hero copy review: no garbled mixed-language text.
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Stop Upload, Kamu Punya");
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Privacy");

      // Tool descriptions wrap instead of being clipped with ellipsis.
      const description = page.getByText("Satukan beberapa dokumen jadi satu berkas.").first();
      await expect(description).toBeVisible();
      const descStyle = await description.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { overflow: cs.overflow, textOverflow: cs.textOverflow, whiteSpace: cs.whiteSpace };
      });
      expect(descStyle.overflow).not.toBe("hidden");
      expect(descStyle.textOverflow).not.toBe("ellipsis");
      expect(descStyle.whiteSpace).not.toBe("nowrap");

      // Last directory entry is reachable by scrolling.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const lastRow = page.locator("ol li").last();
      await expect(lastRow).toContainText("Pemindai");
      const box = await lastRow.boundingBox();
      expect(box, "last row has a box").not.toBeNull();
      expect(box!.y + box!.height).toBeLessThanOrEqual(720 + 1);

      // Header controls visible within the viewport.
      await page.evaluate(() => window.scrollTo(0, 0));
      for (const name of ["Buka menu", "Aktivitas"]) {
        const control = page.getByRole(name === "Aktivitas" ? "link" : "button", { name });
        await expect(control).toBeVisible();
        const b = await control.boundingBox();
        expect(b).not.toBeNull();
        expect(b!.x).toBeGreaterThanOrEqual(0);
        expect(b!.x + b!.width).toBeLessThanOrEqual(width + 1);
      }

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  for (const width of [320, 375, 390, 430]) {
    test(`drawer at ${width}px: fits viewport, closes via overlay, no overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      await page.goto("/#/");
      const dialog = await openDrawer(page);

      const panel = dialog.locator("div").filter({ has: page.getByRole("button", { name: "Tutup menu" }) }).last();
      const panelBox = await panel.boundingBox();
      expect(panelBox).not.toBeNull();
      expect(panelBox!.width).toBeLessThanOrEqual(width);
      expect(await hasHorizontalOverflow(page)).toBe(false);

      // Background scroll locked while drawer is open.
      expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe("hidden");
      await page.mouse.move(width - 5, 360);
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(100);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);

      // Overlay click closes.
      await page.mouse.click(width - 6, 360);
      await expect(dialog).toHaveCount(0);
      expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe("hidden");
    });
  }

  test("drawer closes with Escape and Android/browser back", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#/");
    let dialog = await openDrawer(page);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    dialog = await openDrawer(page);
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(new URL(page.url()).hash).toBe("#/");
  });

  test("drawer scrolls independently on a short screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await page.goto("/#/");
    const dialog = await openDrawer(page);

    const toolList = dialog.locator("nav > div.overflow-y-auto").first();
    const metrics = await toolList.evaluate((el) => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      overflowY: getComputedStyle(el).overflowY,
    }));
    expect(metrics.overflowY).toBe("auto");
    expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);

    await toolList.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    expect(await toolList.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  for (const width of WIDTHS) {
    test(`key screens at ${width}px stay within the viewport`, async ({ page }) => {
      const errors = monitor(page);
      await page.setViewportSize({ width, height: 720 });
      for (const route of ["/merge", "/scan", "/library", "/settings", "/batch", "/about"]) {
        await page.goto(`/#${route}`);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect(await hasHorizontalOverflow(page), `horizontal overflow on ${route} at ${width}px`).toBe(false);
      }
      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("safe-area insets: header, drawer, main and tool action bar", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#/");
    // Emulate what Capacitor's SystemBars plugin injects on <html>.
    await page.evaluate(() => {
      const style = document.documentElement.style;
      style.setProperty("--safe-area-inset-top", "24px");
      style.setProperty("--safe-area-inset-right", "0px");
      style.setProperty("--safe-area-inset-bottom", "34px");
      style.setProperty("--safe-area-inset-left", "0px");
    });

    // Header content sits below the status bar safe area.
    for (const name of ["Buka menu", "Aktivitas"]) {
      const control = page.getByRole(name === "Aktivitas" ? "link" : "button", { name });
      const b = await control.boundingBox();
      expect(b!.y).toBeGreaterThanOrEqual(24);
    }
    const wordmark = page.getByRole("link", { name: /pdfkan, ke beranda/ }).first();
    expect((await wordmark.boundingBox())!.y).toBeGreaterThanOrEqual(24);

    // Main content includes the bottom safe area.
    const mainPadBottom = await page.locator("main").evaluate((el) => getComputedStyle(el).paddingBottom);
    expect(parseFloat(mainPadBottom)).toBeGreaterThanOrEqual(34);

    // Drawer respects top and bottom safe areas and keeps content reachable.
    const dialog = await openDrawer(page);
    const nav = dialog.locator("nav").first();
    const pad = await nav.evaluate((el) => ({
      top: parseFloat(getComputedStyle(el).paddingTop),
      bottom: parseFloat(getComputedStyle(el).paddingBottom),
    }));
    expect(pad.top).toBeGreaterThanOrEqual(16 + 24);
    expect(pad.bottom).toBeGreaterThanOrEqual(16 + 34);
    const closeBtn = page.getByRole("button", { name: "Tutup menu" });
    expect((await closeBtn.boundingBox())!.y).toBeGreaterThanOrEqual(24);
    const copyright = nav.getByText(/2026 Naonao/);
    const cbox = await copyright.boundingBox();
    expect(cbox!.y + cbox!.height).toBeLessThanOrEqual(844 - 34 + 1);
    await page.keyboard.press("Escape");

    // Tool page: fixed action bar clears the bottom safe area; content keeps pb-24.
    await page.goto("/#/merge");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const actionBar = page.locator("div.fixed.bottom-0").filter({ has: page.locator("button") }).last();
    const barStyle = await actionBar.evaluate((el) => ({
      paddingBottom: parseFloat(getComputedStyle(el).paddingBottom),
      bottom: parseFloat(getComputedStyle(el).bottom),
    }));
    expect(barStyle.paddingBottom).toBeGreaterThanOrEqual(16 + 34);
    expect(barStyle.bottom).toBe(0);
    const contentPad = await page
      .locator("main .space-y-4")
      .last()
      .evaluate((el) => parseFloat(getComputedStyle(el).paddingBottom));
    expect(contentPad).toBeGreaterThanOrEqual(96);

    // Keyboard height lifts the fixed action bar and pads the main scroll area.
    await page.evaluate(() => document.documentElement.style.setProperty("--keyboard-height", "300px"));
    const barWithKeyboard = await page.locator("div.fixed.bottom-0").filter({ has: page.locator("button") }).last().evaluate((el) => ({
      bottom: parseFloat(getComputedStyle(el).bottom),
      paddingBottom: parseFloat(getComputedStyle(el).paddingBottom),
    }));
    expect(barWithKeyboard.bottom).toBe(300);
    expect(barWithKeyboard.paddingBottom).toBeGreaterThanOrEqual(16 + 34);
    const mainKeyboardPad = await page.locator("main").evaluate((el) => parseFloat(getComputedStyle(el).paddingBottom));
    expect(mainKeyboardPad).toBeGreaterThanOrEqual(34 + 300);
  });

  test("landscape phone: no overflow, drawer fits and scrolls", async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto("/#/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await hasHorizontalOverflow(page)).toBe(false);

    const dialog = await openDrawer(page);
    const panel = dialog.locator("div").filter({ has: page.getByRole("button", { name: "Tutup menu" }) }).last();
    const panelBox = await panel.boundingBox();
    expect(panelBox!.height).toBeLessThanOrEqual(390 + 1);
    await expect(page.getByRole("button", { name: "Tutup menu" })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.goto("/#/merge");
    expect(await hasHorizontalOverflow(page)).toBe(false);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("desktop layout is preserved", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/#/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await hasHorizontalOverflow(page)).toBe(false);
    // Desktop sidebar visible; mobile header hidden.
    const sidebar = page.locator("aside");
    await expect(sidebar).toBeVisible();
    await expect(page.getByRole("button", { name: "Buka menu" })).toBeHidden();
  });
});
