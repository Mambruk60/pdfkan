import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { expectA11y, expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

async function pageLines(path: string): Promise<string[]> {
  const data = new Uint8Array(fs.readFileSync(path));
  const doc = await pdfjs.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
  }).promise;
  try {
    const out: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      out.push(
        content.items
          .map((item: { str?: string }) => item.str ?? "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim()
      );
    }
    return out;
  } finally {
    await doc.destroy();
  }
}

test.describe("F29 Ruang Kerja (workspace)", () => {
  test("F29-H1 views pages with zoom, thumbnails and text search", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/workspace");
    await expect(page.getByRole("heading", { level: 1, name: "Ruang Kerja." })).toBeVisible();
    await upload(page, [PDF2]);
    await expect(page.getByText("HALAMAN 1 DARI 2")).toBeVisible();
    await expectA11y(page);

    await page.getByRole("button", { name: "Halaman berikutnya" }).click();
    await expect(page.getByText("HALAMAN 2 DARI 2")).toBeVisible();
    await page.getByRole("button", { name: "Ke halaman 1" }).click();
    await expect(page.getByText("HALAMAN 1 DARI 2")).toBeVisible();

    await expect(page.getByText("100%", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Perbesar" }).click();
    await expect(page.getByText("125%", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Perkecil" }).click();
    await expect(page.getByText("100%", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Perbesar" }).click();
    await page.getByRole("button", { name: "Pas lebar" }).click();
    await expect(page.getByText("100%", { exact: true })).toBeVisible();

    // search jumps to the matching page and highlights it
    await page.getByLabel("Cari teks di PDF").fill("second");
    await page.getByRole("button", { name: "Cari", exact: true }).click();
    await expect(page.getByText("1 kecocokan di 1 halaman")).toBeVisible();
    await expect(page.getByText("HALAMAN 2 DARI 2")).toBeVisible();
    await expect(page.getByTestId("ws-match").first()).toBeVisible();

    await page.getByLabel("Cari teks di PDF").fill("zzzz-tidak-ada");
    await page.getByRole("button", { name: "Cari", exact: true }).click();
    await expect(page.getByText("Tidak ditemukan di teks PDF ini.")).toBeVisible();
    expectNoErrors(errors);
  });

  test("F29-E1 adds text, highlight and box overlays and bakes them into the PDF", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = monitor(page);
    await page.goto("/#/workspace");
    await upload(page, [PDF2]);
    await expect(page.getByText("HALAMAN 1 DARI 2")).toBeVisible();

    // text overlay
    await page.getByRole("button", { name: "Teks", exact: true }).click();
    await page.getByTestId("ws-preview").click({ position: { x: 140, y: 120 } });
    const textMark = page.getByRole("button", { name: /Teks di halaman 1/ });
    await expect(textMark).toBeVisible();
    await page.getByLabel("Isi teks").fill("Disetujui");
    await expect(textMark).toHaveText("Disetujui");

    // nudge with the keyboard
    const before = await textMark.evaluate((el) => parseFloat((el as HTMLElement).style.left));
    await textMark.focus();
    await page.keyboard.press("ArrowRight");
    const after = await textMark.evaluate((el) => parseFloat((el as HTMLElement).style.left));
    expect(after).toBeGreaterThan(before);

    // highlight + box
    await page.getByRole("button", { name: "Sorot", exact: true }).click();
    await page.getByTestId("ws-preview").click({ position: { x: 150, y: 230 } });
    await expect(page.getByRole("button", { name: /Sorotan di halaman 1/ })).toBeVisible();
    await page.getByRole("button", { name: "Kotak", exact: true }).click();
    await page.getByTestId("ws-preview").click({ position: { x: 180, y: 320 } });
    await expect(page.getByRole("button", { name: /Kotak di halaman 1/ })).toBeVisible();

    await page.getByRole("button", { name: "Simpan PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const download = await dl;
    expect(download.suggestedFilename()).toBe("sample-2p-diedit.pdf");
    const out = test.info().outputPath("edited.pdf");
    await download.saveAs(out);
    const doc = await PDFDocument.load(fs.readFileSync(out));
    expect(doc.getPageCount()).toBe(2);
    const lines = await pageLines(out);
    expect(lines[0]).toContain("Alpha document");
    expect(lines[0]).toContain("Disetujui");
    expect(lines[1]).toContain("Alpha second page");
    expect(lines[1]).not.toContain("Disetujui");
    expectNoErrors(errors);
  });

  test("F29-E2 opens a document saved in Pustaka", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/library");
    await upload(page, [PDF2]);
    await expect(page.getByText("sample-2p.pdf", { exact: true })).toBeVisible();

    await page.goto("/#/workspace");
    const fromLibrary = page.getByRole("button", { name: /sample-2p\.pdf/ });
    await expect(fromLibrary).toBeVisible();
    await fromLibrary.click();
    await expect(page.getByText("HALAMAN 1 DARI 2")).toBeVisible();
    expectNoErrors(errors);
  });
});
