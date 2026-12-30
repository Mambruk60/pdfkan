import { test, expect } from "@playwright/test";
import { monitor } from "./helpers";

const ROUTES = [
  "/",
  "/merge",
  "/split",
  "/compress",
  "/protect",
  "/unlock",
  "/rotate-pdf",
  "/rearrange-pdf",
  "/page-numbers",
  "/watermark",
  "/metadata",
  "/signature",
  "/grayscale",
  "/pdf-to-image",
  "/image-to-pdf",
  "/extract-images",
  "/pdf-to-text",
  "/repair",
  "/delete-pages",
  "/insert-pdf",
  "/crop-pdf",
  "/resize-pdf",
  "/n-up",
  "/booklet",
  "/header-footer",
  "/fill-form",
  "/stamp-pdf",
  "/redact-pdf",
  "/restrict-pdf",
  "/pdf-to-word",
  "/invert-pdf",
  "/ocr-pdf",
  "/compare-pdf",
  "/sanitize-pdf",
  "/extract-tables",
  "/scan",
  "/library",
  "/batch",
  "/workspace",
  "/create",
  "/settings",
  "/about",
  "/thanks",
  "/welcome",
];

test.describe("mobile layout at 390x844", () => {
  for (const route of ROUTES) {
    test(`${route} has a level-1 heading, no horizontal overflow and no console errors`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const errors = monitor(page);
      // The app is hash-routed (src/lib/router.ts), so the route lives after "#".
      await page.goto(`/#${route}`);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      );
      expect(overflow, `horizontal overflow on ${route}`).toBe(false);

      expect(errors, `console/page errors on ${route}:\n${errors.join("\n")}`).toEqual([]);
    });
  }
});
