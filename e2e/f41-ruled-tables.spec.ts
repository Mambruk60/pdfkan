import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { expectNoErrors, monitor, upload } from "./helpers";

/** Ruled table (vector lines) with an empty middle cell and a paragraph above it. */
async function makeRuledTablePdf(path: string): Promise<string> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 842]);
  page.drawText("Daftar Harga Barang", { x: 50, y: 800, size: 14, font });

  const xs = [50, 220, 380, 545];
  const ys = [760, 735, 710, 685, 660];
  for (const y of ys) {
    page.drawLine({ start: { x: xs[0], y }, end: { x: xs[xs.length - 1], y }, thickness: 1.2, color: undefined });
  }
  for (const x of xs) {
    page.drawLine({ start: { x, y: ys[0] }, end: { x, y: ys[ys.length - 1] }, thickness: 1.2 });
  }
  const rows = [
    ["Nama", "Jumlah", "Harga"],
    ["Apel", "3", "15000"],
    ["Jeruk", "12", "8000"],
    ["Total", "", "23000"],
  ];
  rows.forEach((row, ri) => {
    row.forEach((cell, ci) => {
      if (cell) page.drawText(cell, { x: xs[ci] + 8, y: ys[ri] - 18, size: 11, font });
    });
  });
  fs.writeFileSync(path, await doc.save());
  return path;
}

test.describe("F41 Ruled table detection", () => {
  test("F41-H1 detects the drawn grid and keeps empty cells", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = monitor(page);
    const pdf = await makeRuledTablePdf(test.info().outputPath("ruled-table.pdf"));
    await page.goto("/#/extract-tables");
    await upload(page, [pdf]);
    await page.getByRole("main").getByRole("button", { name: "Ekstrak tabel" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/1 tabel · 4 baris/)).toBeVisible();

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const out = test.info().outputPath("ruled.csv");
    await (await dl).saveAs(out);
    const csv = fs.readFileSync(out, "utf8").trim().split("\n");
    expect(csv).toEqual(["Nama,Jumlah,Harga", "Apel,3,15000", "Jeruk,12,8000", "Total,,23000"]);
    expectNoErrors(errors);
  });
});
