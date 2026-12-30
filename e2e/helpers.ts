import fs from "node:fs";
import { expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

/** Collect console errors, page errors and 5xx responses for one test. */
export function monitor(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  page.on("pageerror", (err) => errors.push(`pageerror: ${String(err)}`));
  page.on("response", (res) => {
    if (res.status() >= 500) errors.push(`${res.status()} on ${res.url()}`);
  });
  return errors;
}

export function expectNoErrors(errors: string[]): void {
  expect(errors, errors.join("\n")).toEqual([]);
}

/** Set files on the first hidden file input of the page. */
export async function upload(page: Page, files: string[]): Promise<void> {
  await page.locator('input[type="file"]').first().setInputFiles(files);
}

export async function expectA11y(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.length} nodes`),
    JSON.stringify(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })))
  ).toEqual([]);
}

/** Extracts the text layer of a PDF, useful for verifying OCR output. */
export async function pageText(path: string): Promise<string> {
  const data = new Uint8Array(fs.readFileSync(path));
  const doc = await pdfjs.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
  }).promise;
  try {
    let out = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      out += content.items
        .map((item: { str?: string }) => item.str ?? "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      out += "\n";
    }
    return out;
  } finally {
    await doc.destroy();
  }
}
