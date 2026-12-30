import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { expectNoErrors, monitor } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

test.describe("F36 Platform: open files handed to the app", () => {
  test("F36-H1 a PWA file launch opens the PDF in Ruang Kerja", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = monitor(page);
    // Simulate the browser launch queue used when an installed PWA receives a file.
    await page.addInitScript(() => {
      Object.defineProperty(window, "launchQueue", {
        configurable: true,
        value: {
          setConsumer: (cb: unknown) => {
            (window as unknown as { __lqConsumer?: unknown }).__lqConsumer = cb;
          },
        },
      });
    });
    await page.goto("/#/library");
    await expect
      .poll(() => page.evaluate(() => typeof (window as unknown as { __lqConsumer?: unknown }).__lqConsumer))
      .toBe("function");

    const b64 = fs.readFileSync(PDF2).toString("base64");
    await page.evaluate(async (data) => {
      const bin = atob(data);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const file = new File([arr], "dibuka.pdf", { type: "application/pdf" });
      const consumer = (window as unknown as { __lqConsumer: (p: unknown) => Promise<void> }).__lqConsumer;
      await consumer({ files: [{ getFile: async () => file }] });
    }, b64);

    await expect(page).toHaveURL(/#\/workspace/);
    await expect(page.getByText("HALAMAN 1 DARI 2")).toBeVisible();
    expectNoErrors(errors);
  });

  test("F36-E1 the manifest registers PDF as a handled file type", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/");
    const manifest = await page.evaluate(async () => {
      const res = await fetch("/manifest.webmanifest");
      return (await res.json()) as { file_handlers?: Array<{ action: string; accept: Record<string, string[]> }> };
    });
    expect(manifest.file_handlers?.[0]?.accept?.["application/pdf"]).toContain(".pdf");
    expectNoErrors(errors);
  });
});
