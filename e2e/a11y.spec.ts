import { test } from "@playwright/test";
import { expectA11y } from "./helpers";

const routes = [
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
  "/settings",
  "/about",
  "/thanks",
  "/welcome",
];

test.describe("Accessibility (axe)", () => {
  for (const route of routes) {
    test(`${route} has no accessibility violations`, async ({ page }) => {
      await page.goto(route);
      await expectA11y(page);
    });
  }
});
