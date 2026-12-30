import { PDFDocument, StandardFonts, rgb } from "@cantoo/pdf-lib";
import fs from "node:fs";

const doc = await PDFDocument.create();
const page = doc.addPage([595.28, 841.89]);
const font = await doc.embedFont(StandardFonts.Helvetica);
page.drawText("Formulir uji pdfkan", { x: 50, y: 790, size: 18, font, color: rgb(0.1, 0.1, 0.1) });
page.drawText("Nama lengkap", { x: 50, y: 732, size: 11, font });
page.drawText("Kota", { x: 50, y: 642, size: 11, font });
page.drawText("Warna", { x: 50, y: 522, size: 11, font });

const form = doc.getForm();
const nama = form.createTextField("nama_lengkap");
nama.addToPage(page, { x: 50, y: 700, width: 260, height: 24, font });
const setuju = form.createCheckBox("setuju");
setuju.addToPage(page, { x: 50, y: 668, width: 16, height: 16 });
page.drawText("Saya setuju", { x: 72, y: 671, size: 11, font });
const kota = form.createDropdown("kota");
kota.addOptions(["Jakarta", "Bandung", "Surabaya"]);
kota.addToPage(page, { x: 50, y: 610, width: 220, height: 24, font });
const gender = form.createRadioGroup("gender");
gender.addOptionToPage("Laki-laki", page, { x: 50, y: 562, width: 16, height: 16 });
gender.addOptionToPage("Perempuan", page, { x: 140, y: 562, width: 16, height: 16 });
const warna = form.createOptionList("warna");
warna.addOptions(["Merah", "Hijau", "Biru"]);
warna.enableMultiselect();
warna.addToPage(page, { x: 50, y: 450, width: 140, height: 60, font });

const bytes = await doc.save();
fs.writeFileSync("replica/testdata/form-sample.pdf", bytes);
console.log("saved", bytes.length);

