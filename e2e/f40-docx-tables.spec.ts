import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { strFromU8, unzipSync } from "fflate";
import { expectNoErrors, monitor, upload } from "./helpers";

async function makeTablePdf(path: string): Promise<string> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 842]);
  const rows = [
    ["Nama", "Jumlah", "Harga"],
    ["Apel", "3", "15000"],
    ["Jeruk", "12", "8000"],
  ];
  const xs = [50, 220, 380];
  let y = 760;
  for (const row of rows) {
    row.forEach((cell, i) => page.drawText(cell, { x: xs[i], y, size: 12, font }));
    y -= 25;
  }
  fs.writeFileSync(path, await doc.save());
  return path;
}

test.describe("F40 PDF to Word with native tables", () => {
  test("F40-H1 exports detected tables as Word tables", async ({ page }) => {
    test.setTimeout(60_000);
    const errors = monitor(page);
    const pdf = await makeTablePdf(test.info().outputPath("table-word.pdf"));
    await page.goto("/#/pdf-to-word");
    await upload(page, [pdf]);
    await page.getByRole("button", { name: "Konversi ke Word" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText(/1 tabel siap diekspor ke Word/)).toBeVisible();

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const out = test.info().outputPath("table.docx");
    await (await dl).saveAs(out);
    const zip = unzipSync(new Uint8Array(fs.readFileSync(out)));
    expect(Object.keys(zip)).toContain("[Content_Types].xml");
    const xml = strFromU8(zip["word/document.xml"]);
    expect(xml).toContain("<w:tbl>");
    expect(xml).toContain("Apel");
    expect(xml).toContain("15000");
    expect(xml).toContain("Nama");
    expectNoErrors(errors);
  });
});
