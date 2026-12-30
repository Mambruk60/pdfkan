import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "@cantoo/pdf-lib";
import type { ToolOutput } from "./pdf";

const A4: [number, number] = [595.28, 841.89];
const A4_LANDSCAPE: [number, number] = [841.89, 595.28];
const INK = rgb(0.08, 0.1, 0.09);
const MUTED = rgb(0.42, 0.46, 0.44);
const ACCENT = rgb(0.07, 0.48, 0.26);

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= maxWidth || !line) line = next;
      else {
        out.push(line);
        line = word;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function centered(page: PDFPage, text: string, font: PDFFont, size: number, y: number, color = INK) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: (page.getWidth() - width) / 2, y, size, font, color });
}

function rightAligned(page: PDFPage, text: string, font: PDFFont, size: number, y: number, margin: number, color = INK) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: page.getWidth() - margin - width, y, size, font, color });
}

function paragraphs(
  page: PDFPage,
  text: string,
  font: PDFFont,
  size: number,
  x: number,
  topY: number,
  maxWidth: number,
  lineHeight: number
): number {
  let y = topY;
  for (const line of wrap(text, font, size, maxWidth)) {
    if (line) page.drawText(line, { x, y, size, font, color: INK });
    y -= lineHeight;
  }
  return y;
}

export type LetterInput = {
  title: string;
  number: string;
  date: string;
  recipient: string;
  body: string;
  sender: string;
};

export async function makeLetter(input: LetterInput): Promise<ToolOutput> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage(A4);
  const margin = 56;
  const maxWidth = page.getWidth() - margin * 2;
  let y = page.getHeight() - 72;

  if (input.title.trim()) {
    centered(page, input.title.trim(), bold, 16, y);
    y -= 34;
  }
  if (input.number.trim()) {
    page.drawText(`Nomor: ${input.number.trim()}`, { x: margin, y, size: 10, font, color: MUTED });
  }
  if (input.date.trim()) {
    rightAligned(page, input.date.trim(), font, 10, y, margin, MUTED);
  }
  if (input.number.trim() || input.date.trim()) y -= 28;
  if (input.recipient.trim()) {
    page.drawText(`Kepada Yth. ${input.recipient.trim()}`, { x: margin, y, size: 11, font, color: INK });
    y -= 24;
  }
  y = paragraphs(page, input.body, font, 11, margin, y, maxWidth, 17);
  if (input.sender.trim()) {
    y -= 26;
    let sy = Math.max(y, 96);
    for (const line of input.sender.split(/\r?\n/)) {
      if (line.trim()) rightAligned(page, line.trim(), bold, 11, sy, margin);
      sy -= 16;
    }
  }
  return { name: "surat.pdf", mime: "application/pdf", bytes: await doc.save() };
}

export type CertificateInput = {
  title: string;
  name: string;
  description: string;
  issuer: string;
  date: string;
};

export async function makeCertificate(input: CertificateInput): Promise<ToolOutput> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage(A4_LANDSCAPE);
  const W = page.getWidth();
  const H = page.getHeight();

  page.drawRectangle({ x: 26, y: 26, width: W - 52, height: H - 52, borderColor: INK, borderWidth: 3 });
  page.drawRectangle({ x: 38, y: 38, width: W - 76, height: H - 76, borderColor: ACCENT, borderWidth: 1 });

  centered(page, input.title.trim() || "Sertifikat", bold, 30, H - 128);
  centered(page, "Diberikan kepada", font, 12, H - 170, MUTED);
  centered(page, input.name.trim(), bold, 36, H - 232, ACCENT);
  if (input.description.trim()) {
    const lines = wrap(input.description, font, 12, W - 200);
    let y = H - 284;
    for (const line of lines) {
      if (line) centered(page, line, font, 12, y);
      y -= 18;
    }
  }
  if (input.issuer.trim()) centered(page, input.issuer.trim(), bold, 12, 118);
  if (input.date.trim()) centered(page, input.date.trim(), font, 11, 98, MUTED);
  return { name: "sertifikat.pdf", mime: "application/pdf", bytes: await doc.save() };
}

export type ReceiptInput = {
  number: string;
  from: string;
  amount: string;
  forText: string;
  date: string;
  receiver: string;
};

export async function makeReceipt(input: ReceiptInput): Promise<ToolOutput> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage(A4);
  const W = page.getWidth();
  const margin = 56;
  const maxWidth = W - margin * 2;

  centered(page, "KWITANSI", bold, 20, page.getHeight() - 78);
  if (input.number.trim()) centered(page, `No. ${input.number.trim()}`, font, 10, page.getHeight() - 98, MUTED);
  page.drawLine({
    start: { x: margin, y: page.getHeight() - 116 },
    end: { x: W - margin, y: page.getHeight() - 116 },
    thickness: 1,
    color: INK,
  });

  let y = page.getHeight() - 150;
  if (input.date.trim()) {
    rightAligned(page, input.date.trim(), font, 10, y, margin, MUTED);
  }
  const row = (label: string, value: string) => {
    page.drawText(label, { x: margin, y, size: 9, font, color: MUTED });
    y -= 17;
    if (value.trim()) {
      const lines = wrap(value, bold, 13, maxWidth);
      for (const line of lines) {
        page.drawText(line, { x: margin, y, size: 13, font: bold, color: INK });
        y -= 18;
      }
    }
    y -= 16;
  };
  row("SUDAH TERIMA DARI", input.from);
  row("UANG SEBANYAK", input.amount);
  row("UNTUK PEMBAYARAN", input.forText);

  const signY = Math.max(y - 44, 140);
  rightAligned(page, "Penerima,", font, 10, signY, margin, MUTED);
  rightAligned(page, input.receiver.trim() || "________________", bold, 12, signY - 64, margin);
  return { name: "kwitansi.pdf", mime: "application/pdf", bytes: await doc.save() };
}
