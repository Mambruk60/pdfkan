import { expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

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
