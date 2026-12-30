import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { strFromU8, unzipSync } from "fflate";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";

async function makeTablePdf(path: string): Promise<string> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 842]);
  const rows = [
    ["Nama", "Jumlah", "Harga"],
    ["Apel", "3", "15000"],
    ["Jeruk", "12", "8000"],
    ["Total", "", "23000"],
  ];
  const xs = [50, 220, 380];
  let y = 760;
  for (const row of rows) {
    row.forEach((cell, i) => {
      if (cell) page.drawText(cell, { x: xs[i], y, size: 12, font });
    });
    y -= 25;
  }
  fs.writeFileSync(path, await doc.save());
  return path;
}

test.describe("F31 Ekstrak Tabel", () => {
  test("F31-H1 extracts a simple text table into CSV", async ({ page }) => {
    const errors = monitor(page);
    const tablePdf = await makeTablePdf(test.info().outputPath("table.pdf"));
    await page.goto("/#/extract-tables");
    await upload(page, [tablePdf]);
    await page.getByRole("main").getByRole("button", { name: "Ekstrak tabel" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    await expect(page.getByText(/1 tabel · 4 baris/)).toBeVisible();
    await expect(page.getByRole("cell", { name: "Apel" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "15000" })).toBeVisible();

    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const download = await dl;
    expect(download.suggestedFilename()).toBe("tabel.csv");
    const out = test.info().outputPath("tabel.csv");
    await download.saveAs(out);
    const csv = fs.readFileSync(out, "utf8");
    expect(csv).toContain("Nama,Jumlah,Harga");
    expect(csv).toContain("Apel,3,15000");
    expect(csv).toContain("Jeruk,12,8000");
    expect(csv).toContain("Total,23000");
    expectNoErrors(errors);
  });

  test("F31-E2 exports an Excel workbook with one sheet per table", async ({ page }) => {
    test.setTimeout(60_000);
    const tablePdf = await makeTablePdf(test.info().outputPath("table-xlsx.pdf"));
    await page.goto("/#/extract-tables");
    await upload(page, [tablePdf]);
    await page.getByRole("radio", { name: /Excel \(XLSX\)/ }).click();
    await page.getByRole("main").getByRole("button", { name: "Ekstrak tabel" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh", exact: true }).click();
    const download = await dl;
    expect(download.suggestedFilename()).toBe("tabel.xlsx");
    const out = test.info().outputPath("tabel.xlsx");
    await download.saveAs(out);

    const entries = unzipSync(new Uint8Array(fs.readFileSync(out)));
    const sheet = strFromU8(entries["xl/worksheets/sheet1.xml"]);
    const workbook = strFromU8(entries["xl/workbook.xml"]);
    expect(workbook).toContain('name="Tabel 1"');
    expect(sheet).toContain("Apel");
    expect(sheet).toContain("<v>15000</v>");
    expect(sheet).toContain("Total");
  });

  test("F31-E1 a PDF without a table reports that nothing was found", async ({ page }) => {
    await page.goto("/#/extract-tables");
    await upload(page, [PDF2]);
    await page.getByRole("main").getByRole("button", { name: "Ekstrak tabel" }).click();
    await expect(page.getByRole("alert").last()).toContainText("Tidak ada tabel yang terdeteksi");
  });
});
