import { test, expect } from "@playwright/test";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { expectNoErrors, monitor } from "./helpers";

const DIST = path.join(process.cwd(), "dist");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".wasm": "application/wasm",
  ".gz": "application/gzip",
};

let server: http.Server;
let baseURL = "";

test.beforeAll(async () => {
  if (!fs.existsSync(path.join(DIST, "index.html")) || !fs.existsSync(path.join(DIST, "sw.js"))) {
    throw new Error("Produksi belum dibangun. Jalankan npm run build terlebih dahulu.");
  }

  server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
      const filePath = path.resolve(DIST, "." + pathname);

      if (!filePath.startsWith(DIST)) {
        res.writeHead(403).end("Forbidden");
        return;
      }

      let target = filePath;
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        // SPA fallback untuk rute tanpa ekstensi.
        if (!path.extname(pathname)) {
          target = path.join(DIST, "index.html");
        } else {
          res.writeHead(404).end("Not found");
          return;
        }
      }

      const ext = path.extname(target).toLowerCase();
      fs.readFile(target, (err, data) => {
        if (err) {
          res.writeHead(500).end("Read error");
          return;
        }
        res.writeHead(200, {
          "Content-Type": MIME[ext] ?? "application/octet-stream",
          "Content-Length": String(data.length),
        });
        res.end(data);
      });
    } catch {
      res.writeHead(500).end("Server error");
    }
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  baseURL = `http://127.0.0.1:${address.port}`;
});

test.afterAll(async () => {
  const closable = server as unknown as { closeAllConnections?: () => void };
  closable.closeAllConnections?.();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test.describe("PWA offline", () => {
  test("aplikasi boot ulang saat offline dari service worker precache", async ({ page }) => {
    test.setTimeout(180_000);
    const errors = monitor(page);

    const sw = fs.readFileSync(path.join(DIST, "sw.js"), "utf8");
    expect(sw).toContain("PRECACHE");
    expect(sw).toMatch(/pdf\.worker\.min-[^"]+\.mjs/);

    await page.goto(`${baseURL}/#/`);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();

    await expect
      .poll(
        async () =>
          page.evaluate(async () => {
            const keys = await caches.keys();
            return keys.some((k) => k.startsWith("pdfkan-"));
          }),
        { timeout: 30_000 }
      )
      .toBeTruthy();

    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, {
      timeout: 120_000,
    });

    await page.context().setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Mode offline/)).toBeVisible();

    await page.evaluate(() => {
      window.location.hash = "#/scan";
    });
    await expect(page.getByRole("heading", { name: /Pemindai/ })).toBeVisible();

    await page.context().setOffline(false);
    expectNoErrors(errors);
  });
});