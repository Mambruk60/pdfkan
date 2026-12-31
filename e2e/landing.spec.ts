import { test, expect } from "@playwright/test";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import type { AddressInfo } from "node:net";

const DOCS = path.join(process.cwd(), "docs");
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};

let server: http.Server;
let baseURL = "";
let siteHTML = "";

test.beforeAll(async () => {
  siteHTML = fs.readFileSync(path.join(DOCS, "index.html"), "utf8");
  server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
      let target = path.resolve(DOCS, "." + pathname);
      if (!target.startsWith(DOCS) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        target = path.join(DOCS, "index.html");
      }
      const data = fs.readFileSync(target);
      res.writeHead(200, {
        "Content-Type": MIME[path.extname(target).toLowerCase()] ?? "application/octet-stream",
        "Content-Length": String(data.length),
      });
      res.end(data);
    } catch {
      res.writeHead(500).end("error");
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

test.afterAll(async () => {
  const closable = server as unknown as { closeAllConnections?: () => void };
  closable.closeAllConnections?.();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test.describe("landing page", () => {
  test("download menu works by click, keyboard and touch; links are current", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseURL}/`);
    const toggle = page.locator("#dl-toggle");
    const panel = page.locator("#dl-panel");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("menuitem", { name: /Android APK/ })).toHaveAttribute(
      "href",
      "https://github.com/Mambruk60/pdfkan/releases/download/v0.1.0/pdfkan-release.apk"
    );
    await expect(panel.getByRole("menuitem", { name: /Versi web/ })).toHaveAttribute("href", "./app/");
    await expect(panel.getByRole("menuitem", { name: /Semua rilis/ })).toHaveAttribute(
      "href",
      "https://github.com/Mambruk60/pdfkan/releases"
    );

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();

    // Keyboard toggle (Enter on focused button) and outside click.
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(panel).toBeVisible();
    await page.mouse.click(20, 300);
    await expect(panel).toBeHidden();
  });

  test("landing information is up to date", async ({ page }) => {
    await page.goto(`${baseURL}/`);
    await expect(page.locator("h1")).toContainText("PDF-mu tidak pernah meninggalkan");
    expect(siteHTML).toContain("35 alat");
    expect(siteHTML).not.toMatch(/34 alat|belum diaktifkan|MESTN|Stop Upload kam pu|open source/i);
    await expect(page.locator(".cards .card")).toHaveCount(9);
    await expect(page.locator("#tampilan .shot")).toHaveCount(3);
    await expect(page.locator("#unduh .btn.primary")).toHaveAttribute(
      "href",
      "https://github.com/Mambruk60/pdfkan/releases/download/v0.1.0/pdfkan-release.apk"
    );
  });

  for (const width of [320, 360, 375, 390, 430, 1280]) {
    test(`responsive at ${width}px without horizontal overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${baseURL}/`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      );
      expect(overflow).toBe(false);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("#dl-toggle")).toBeVisible();
      await page.locator("#dl-toggle").click();
      const panel = page.locator("#dl-panel");
      await expect(panel).toBeVisible();
      const box = await panel.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    });
  }
});
