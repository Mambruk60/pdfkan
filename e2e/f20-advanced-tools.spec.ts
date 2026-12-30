import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument } from "@cantoo/pdf-lib";
import { unzipSync, strFromU8 } from "fflate";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { expectNoErrors, monitor, upload } from "./helpers";

const PDF2 = "replica/testdata/sample-2p.pdf";
const PDF3 = "replica/testdata/sample-3p.pdf";
const FORM = "replica/testdata/form-sample.pdf";
const IMAGE = "replica/testdata/test-image.png";

async function loadPdf(path: string, password?: string) {
  return PDFDocument.load(fs.readFileSync(path), password ? { password } : undefined);
}

async function pageTexts(path: string): Promise<string[]> {
  const data = new Uint8Array(fs.readFileSync(path));
  const doc = await pdfjs.getDocument({
    data,
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
  }).promise;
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
  await doc.destroy();
  return out;
}

test.describe("Advanced PDF tools", () => {
  test("delete pages removes the selected page and names the output", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/delete-pages");
    await upload(page, [PDF3]);
    await page.getByRole("button", { name: "Halaman 2" }).click();
    await expect(page.getByText("1 dari 3 akan dihapus · sisa 2")).toBeVisible();
    await page.getByRole("button", { name: "Hapus 1 halaman" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const download = await dl;
    expect(download.suggestedFilename()).toBe("sample-3p-deleted.pdf");
    const path = test.info().outputPath("deleted.pdf");
    await download.saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getPageCount()).toBe(2);
    expectNoErrors(errors);
  });

  test("delete pages finds blank pages automatically", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/#/insert-pdf");
    await upload(page, [PDF2]);
    await page.getByLabel("Halaman kosong").fill("1");
    await page.getByRole("button", { name: "Sisipkan halaman" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const withBlank = test.info().outputPath("with-blank.pdf");
    await (await dl).saveAs(withBlank);

    await page.goto("/#/delete-pages");
    await upload(page, [withBlank]);
    await page.getByRole("button", { name: /Cari halaman kosong otomatis/ }).click();
    await expect(page.getByText("1 halaman kosong ditandai untuk dihapus.")).toBeVisible();
    await expect(page.getByText("1 dari 3 akan dihapus · sisa 2")).toBeVisible();
    await page.getByRole("button", { name: "Hapus 1 halaman" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl2 = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const resultPath = test.info().outputPath("blank-removed.pdf");
    await (await dl2).saveAs(resultPath);
    const doc = await loadPdf(resultPath);
    expect(doc.getPageCount()).toBe(2);
  });

  test("insert PDF merges an extra document at the chosen position", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/insert-pdf");
    await upload(page, [PDF2]);
    await expect(page.getByText("2 halaman · PDF utama")).toBeVisible();
    await upload(page, [PDF3]);
    await expect(page.getByText("PDF tambahan · 1 berkas · 3 halaman")).toBeVisible();
    await page.getByLabel("Sisipkan setelah halaman").fill("1");
    await expect(page.getByText(/Hasil: 2 halaman utama \+ 3 halaman PDF tambahan \+ 0 halaman kosong =/)).toBeVisible();
    await page.getByRole("button", { name: "Sisipkan halaman" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-2p-inserted.pdf");
    const path = test.info().outputPath("inserted.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getPageCount()).toBe(5);
    const texts = await pageTexts(path);
    expect(texts[0]).toContain("Alpha document");
    expect(texts[1]).toContain("Bravo one");
    expect(texts[4]).toContain("Alpha second page");
    expectNoErrors(errors);
  });

  test("insert PDF adds blank pages with the page size", async ({ page }) => {
    await page.goto("/#/insert-pdf");
    await upload(page, [PDF2]);
    await page.getByLabel("Halaman kosong").fill("2");
    await page.getByRole("button", { name: "Sisipkan halaman" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("inserted-blank.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getPageCount()).toBe(4);
    expect(doc.getPage(2).getSize()).toEqual({ width: 612, height: 792 });
  });

  test("crop PDF applies manual margins and auto-crops white space", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = monitor(page);
    await page.goto("/#/crop-pdf");
    await upload(page, [PDF2]);
    await expect(page.getByAltText("Pratinjau halaman 1")).toBeVisible();
    await page.getByLabel("Atas (mm)").fill("10");
    await page.getByLabel("Kiri (mm)").fill("10");
    await page.getByRole("button", { name: "Potong PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("cropped.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    const crop = doc.getPage(0).getCropBox();
    expect(crop.width).toBeCloseTo(612 - 10 * (72 / 25.4), 1);
    expect(crop.height).toBeCloseTo(792 - 10 * (72 / 25.4), 1);

    await page.getByRole("button", { name: "Mulai sesi baru" }).click();
    await upload(page, [PDF2]);
    await expect(page.getByAltText("Pratinjau halaman 1")).toBeVisible();
    await page.getByRole("radio", { name: /Otomatis/ }).click();
    await page.getByRole("button", { name: "Potong PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl2 = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const autoPath = test.info().outputPath("auto-cropped.pdf");
    await (await dl2).saveAs(autoPath);
    const autoDoc = await loadPdf(autoPath);
    const autoCrop = autoDoc.getPage(0).getCropBox();
    expect(autoCrop.width).toBeLessThan(612);
    expect(autoCrop.height).toBeLessThan(792);
    expectNoErrors(errors);
  });

  test("resize PDF changes the paper size and orientation", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/resize-pdf");
    await upload(page, [PDF2]);
    await page.getByLabel("Ukuran tujuan").selectOption("Letter");
    await page.getByLabel("Orientasi").selectOption("landscape");
    await page.getByRole("button", { name: "Ubah ukuran PDF" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("resized.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(0).getSize().width).toBeCloseTo(792, 0);
    expect(doc.getPage(0).getSize().height).toBeCloseTo(612, 0);
    const texts = await pageTexts(path);
    expect(texts[0]).toContain("Alpha document");
    expectNoErrors(errors);
  });

  test("N-up places several pages on one sheet", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/n-up");
    await upload(page, [PDF3]);
    await expect(page.getByText("3 halaman → 2 lembar (2 per lembar)")).toBeVisible();
    await page.getByRole("button", { name: "Buat N-up" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("n-up.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(0).getSize().width).toBeCloseTo(595.28, 0);
    expect(doc.getPage(0).getSize().height).toBeCloseTo(841.89, 0);
    expectNoErrors(errors);
  });

  test("booklet imposes pages in pairs and pads to a multiple of four", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/booklet");
    await upload(page, [PDF3]);
    await expect(page.getByText("3 halaman → 4 slot · 1 lembar · 2 sisi cetak")).toBeVisible();
    await page.getByRole("switch", { name: "Tambah halaman kosong otomatis" }).click();
    await expect(page.getByRole("button", { name: "Buat booklet" })).toBeDisabled();
    await expect(page.getByRole("alert")).toContainText(/kelipatan 4/);
    await page.getByRole("switch", { name: "Tambah halaman kosong otomatis" }).click();
    await page.getByRole("button", { name: "Buat booklet" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("booklet.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(0).getSize().width).toBeCloseTo(841.89, 0);
    expect(doc.getPage(0).getSize().height).toBeCloseTo(595.28, 0);
    expectNoErrors(errors);
  });

  test("header and footer draw template text on every page", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/header-footer");
    await upload(page, [PDF2]);
    await page.getByLabel("Header tengah").fill("Halaman {page} dari {pages}");
    await page.getByLabel("Footer kiri").fill("Judul: {title}");
    await page.getByRole("button", { name: /Terapkan header/ }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("header-footer.pdf");
    await (await dl).saveAs(path);
    const texts = await pageTexts(path);
    expect(texts[0]).toContain("Halaman 1 dari 2");
    expect(texts[0]).toContain("Judul: sample-2p");
    expect(texts[1]).toContain("Halaman 2 dari 2");
    expectNoErrors(errors);
  });

  test("fill form edits fields and keeps them editable", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/fill-form");
    await upload(page, [FORM]);
    await expect(page.getByLabel("nama_lengkap")).toBeVisible();
    await page.getByLabel("nama_lengkap").fill("Budi Santoso");
    await page.getByRole("checkbox", { name: "setuju", exact: true }).click();
    await page.getByLabel("kota").selectOption("Bandung");
    await page.getByLabel("gender").selectOption("Perempuan");
    await page.getByLabel("warna").selectOption(["Merah", "Biru"]);
    await page.getByRole("button", { name: "Simpan formulir" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("filled.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    const form = doc.getForm();
    expect(form.getTextField("nama_lengkap").getText()).toBe("Budi Santoso");
    expect(form.getCheckBox("setuju").isChecked()).toBe(true);
    expect(form.getDropdown("kota").getSelected()).toEqual(["Bandung"]);
    expect(form.getRadioGroup("gender").getSelected()).toBe("Perempuan");
    expect(form.getOptionList("warna").getSelected().sort()).toEqual(["Biru", "Merah"]);
    expectNoErrors(errors);
  });

  test("fill form can flatten fields", async ({ page }) => {
    await page.goto("/#/fill-form");
    await upload(page, [FORM]);
    await expect(page.getByLabel("nama_lengkap")).toBeVisible();
    await page.getByLabel("nama_lengkap").fill("Siti");
    await page.getByRole("checkbox", { name: /Ratakan formulir/ }).click();
    await page.getByRole("button", { name: "Simpan formulir" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("flattened.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getForm().getFields()).toHaveLength(0);
  });

  test("stamp image places an image and keeps the pages", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/stamp-pdf");
    await upload(page, [PDF2]);
    await expect(page.getByText("Pilih gambar stempel")).toBeVisible();
    await upload(page, [IMAGE]);
    await expect(page.getByText("test-image.png")).toBeVisible();
    await page.getByRole("button", { name: "Tempel stempel" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-2p-stamped.pdf");
    const path = test.info().outputPath("stamped.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getPageCount()).toBe(2);
    expectNoErrors(errors);
  });

  test("redact removes text on marked pages and leaves other pages intact", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = monitor(page);
    await page.goto("/#/redact-pdf");
    await upload(page, [PDF2]);
    const preview = page.getByRole("button", { name: /Pratinjau halaman/ });
    await expect(preview).toBeVisible();
    const box = (await preview.boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 30);
    await page.mouse.down();
    await page.mouse.move(box.x + 220, box.y + 100, { steps: 6 });
    await page.mouse.up();
    await expect(page.getByText("Halaman 1 · Area 1")).toBeVisible();
    await page.getByRole("button", { name: "Sensor 1 area" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    const path = test.info().outputPath("redacted.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getPageCount()).toBe(2);
    const texts = await pageTexts(path);
    expect(texts[0]).not.toContain("Alpha document");
    expect(texts[1]).toContain("Alpha second page");
    expectNoErrors(errors);
  });

  test("restrict PDF encrypts with an owner password and permissions", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/restrict-pdf");
    await upload(page, [PDF2]);
    await page.getByLabel("Kata sandi pemilik (wajib)").fill("owner123");
    await page.getByLabel("Konfirmasi kata sandi pemilik").fill("owner999");
    await expect(page.getByRole("button", { name: "Terapkan pembatasan" })).toBeDisabled();
    await page.getByLabel("Konfirmasi kata sandi pemilik").fill("owner123");
    await page.getByRole("button", { name: "Terapkan pembatasan" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-2p-restricted.pdf");
    const path = test.info().outputPath("restricted.pdf");
    await (await dl).saveAs(path);
    const raw = fs.readFileSync(path);
    expect(raw.includes(Buffer.from("/Encrypt"))).toBe(true);
    await expect(PDFDocument.load(raw)).rejects.toThrow(/encrypted/i);
    const doc = await loadPdf(path, "owner123");
    expect(doc.getPageCount()).toBe(2);
    expectNoErrors(errors);
  });

  test("PDF to Word produces a docx with the extracted text", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/pdf-to-word");
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Konversi ke Word" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("sample-2p-word.docx");
    const path = test.info().outputPath("word.docx");
    await (await dl).saveAs(path);
    const zip = unzipSync(new Uint8Array(fs.readFileSync(path)));
    expect(Object.keys(zip)).toContain("[Content_Types].xml");
    expect(Object.keys(zip)).toContain("word/document.xml");
    const xml = strFromU8(zip["word/document.xml"]);
    expect(xml).toContain("Alpha document");
    expect(xml).toContain("Alpha second page");
    expect(xml).toContain('w:type="page"');
    expectNoErrors(errors);
  });

  test("dark mode inverts pages into a valid PDF", async ({ page }) => {
    const errors = monitor(page);
    await page.goto("/#/invert-pdf");
    await upload(page, [PDF2]);
    await page.getByRole("button", { name: "Ubah ke mode gelap" }).click();
    await expect(page.getByText("Siap disimpan")).toBeVisible();
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh" }).click();
    expect((await dl).suggestedFilename()).toBe("dark.pdf");
    const path = test.info().outputPath("dark.pdf");
    await (await dl).saveAs(path);
    const doc = await loadPdf(path);
    expect(doc.getPageCount()).toBe(2);
    expectNoErrors(errors);
  });
});
