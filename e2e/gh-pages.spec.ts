import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { monitor, upload } from "./helpers";

const DOCS = path.join(process.cwd(), "docs");
const PREFIX = "/pdfkan";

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
  ".wasm": "application/wasm",
  ".gz": "application/gzip",
};

let server: http.Server;
let baseURL = "";

test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (!url.pathname.startsWith(PREFIX)) {
        res.writeHead(404).end("not under prefix");
        return;
      }
      let rel = decodeURIComponent(url.pathname.slice(PREFIX.length));
      if (rel === "" || rel === "/") rel = "/index.html";
      const isApp = rel === "/app" || rel.startsWith("/app/");
      let target = path.resolve(DOCS, "." + rel);
      if (!target.startsWith(DOCS)) {
        res.writeHead(403).end("forbidden");
        return;
      }
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        // Directory index or SPA fallback within the app.
        const asDirIndex = path.join(target, "index.html");
        if (fs.existsSync(asDirIndex)) {
          target = asDirIndex;
        } else if (isApp && !path.extname(rel)) {
          target = path.join(DOCS, "app", "index.html");
        } else {
          res.writeHead(404).end("not found: " + url.pathname);
          return;
        }
      }
      const data = fs.readFileSync(target);
      res.writeHead(200, {
        "Content-Type": MIME[path.extname(target).toLowerCase()] ?? "application/octet-stream",
        "Content-Length": data.length,
      });
      res.end(data);
    } catch {
      res.writeHead(500).end("server error");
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

async function makeTextImage(page: Page): Promise<string> {
  await page.goto(`${baseURL}${PREFIX}/app/`);
  const dataUrl = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 320;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#000000";
    ctx.font = "bold 64px sans-serif";
    ctx.fillText("HALO SUBPATH 123", 40, 180);
    return c.toDataURL("image/png");
  });
  const img = test.info().outputPath("subpath-text.png");
  fs.writeFileSync(img, Buffer.from(dataUrl.split(",")[1], "base64"));
  return img;
}

test.describe("GitHub Pages subpath deployment (/pdfkan/app/)", () => {
  test("web app renders with all relative assets, manifest and SW under subpath", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = monitor(page);
    const failed: string[] = [];
    page.on("response", (r) => {
      if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
    });
    page.on("requestfailed", (r) => failed.push(`failed ${r.url()} ${r.failure()?.errorText ?? ""}`));

    await page.goto(`${baseURL}${PREFIX}/app/`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Stop Upload");
    expect(failed, failed.join("\n")).toEqual([]);
    expect(errors, errors.join("\n")).toEqual([]);

    // Manifest resolves relative to /pdfkan/app/ and its start_url/icons exist.
    const manifestInfo = await page.evaluate(async () => {
      const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!;
      const res = await fetch(link.href);
      const json = await res.json();
      return {
        href: link.href,
        status: res.status,
        start: new URL(json.start_url, link.href).href,
        scope: new URL(json.scope, link.href).href,
        icons: json.icons.map((i: { src: string }) => new URL(i.src, link.href).href),
      };
    });
    expect(manifestInfo.status).toBe(200);
    expect(manifestInfo.href).toBe(`${baseURL}${PREFIX}/app/manifest.webmanifest`);
    expect(manifestInfo.start).toBe(`${baseURL}${PREFIX}/app/`);
    expect(manifestInfo.scope).toBe(`${baseURL}${PREFIX}/app/`);
    for (const icon of manifestInfo.icons) {
      const status = await page.evaluate(async (u) => (await fetch(u)).status, icon);
      expect(status, `icon ${icon}`).toBe(200);
    }

    // Service worker registers in the app scope and boots offline.
    await expect
      .poll(async () => page.evaluate(async () => (await navigator.serviceWorker.ready).scope), { timeout: 60_000 })
      .toBe(`${baseURL}${PREFIX}/app/`);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 120_000 });
    await page.context().setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 30_000 });
    await page.evaluate(() => {
      window.location.hash = "#/merge";
    });
    await expect(page.getByRole("heading", { name: /Gabung PDF/ })).toBeVisible();
    await page.context().setOffline(false);
  });

  test("PDF tools + merge worker work under subpath", async ({ page }) => {
    const failed: string[] = [];
    page.on("response", (r) => {
      if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
    });
    await page.goto(`${baseURL}${PREFIX}/app/#/merge`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await upload(page, ["replica/testdata/sample-2p.pdf", "replica/testdata/sample-3p.pdf"]);
    await expect(page.getByText("2 berkas")).toBeVisible();
    await page.getByRole("button", { name: "Gabung PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 60_000 });
    expect(failed, failed.join("\n")).toEqual([]);
  });

  test("OCR assets (tesseract worker/core/lang) load under subpath", async ({ page }) => {
    test.setTimeout(180_000);
    const img = await makeTextImage(page);
    const failed: string[] = [];
    page.on("response", (r) => {
      if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
    });
    await page.goto(`${baseURL}${PREFIX}/app/#/scan`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await upload(page, [img]);
    await expect(page.getByText("1 gambar")).toBeVisible();
    await page.getByRole("button", { name: /Pindai/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 120_000 });
    expect(failed, failed.join("\n")).toEqual([]);
  });

  test("landing page links app under the same subpath", async ({ page }) => {
    await page.goto(`${baseURL}${PREFIX}/`);
    await expect(page.locator("h1")).toContainText("PDF-mu tidak pernah meninggalkan");
    const appLink = page.locator('main a[href="./app/"]').first();
    await expect(appLink).toBeVisible();
    await expect(appLink).toHaveAttribute("href", "./app/");
  });
});
