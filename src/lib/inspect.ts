import { PDFDocument } from "@cantoo/pdf-lib";
import { qpdfCheck } from "./engines/qpdf";
import { formatBytes } from "./utils";

export type InspectionItem = { label: string; ok: boolean; detail: string };

function latin1(bytes: ArrayBuffer, start = 0, end = bytes.byteLength): string {
  return new TextDecoder("latin1").decode(new Uint8Array(bytes.slice(start, end)));
}

function checkXref(bytes: ArrayBuffer): InspectionItem {
  const label = "Tabel referensi silang (xref)";
  const tail = latin1(bytes, Math.max(0, bytes.byteLength - 4096), bytes.byteLength);
  const matches = [...tail.matchAll(/startxref\s+(\d+)/g)];
  if (matches.length === 0) return { label, ok: false, detail: "Penunjuk startxref tidak ditemukan" };
  const offset = Number(matches[matches.length - 1][1]);
  if (!Number.isFinite(offset) || offset < 0 || offset >= bytes.byteLength) {
    return { label, ok: false, detail: "Penunjuk startxref berada di luar berkas" };
  }
  const region = latin1(bytes, offset, Math.min(bytes.byteLength, offset + 65536));
  if (/^\d+\s+\d+\s+obj\b/.test(region)) {
    return { label, ok: true, detail: "Tabel referensi silang stream (terkompresi)" };
  }
  if (!region.startsWith("xref")) {
    return { label, ok: false, detail: "Penunjuk startxref tidak menunjuk ke tabel xref" };
  }
  const entries = [...region.matchAll(/^(\d{10}) (\d{5}) ([nf])\s*$/gm)];
  const inUse = entries.filter((e) => e[3] === "n");
  let invalid = 0;
  for (const e of inUse) {
    const o = Number(e[1]);
    if (o <= 0 || o >= bytes.byteLength) {
      invalid++;
      continue;
    }
    const head = latin1(bytes, o, Math.min(bytes.byteLength, o + 24));
    if (!/^\d+\s+\d+\s+obj\b/.test(head)) invalid++;
  }
  if (inUse.length === 0) return { label, ok: false, detail: "Tabel xref tidak berisi objek" };
  if (invalid > 0) {
    return { label, ok: false, detail: `Tabel xref rusak: ${invalid} dari ${inUse.length} entri tidak menunjuk ke objek` };
  }
  return { label, ok: true, detail: `${inUse.length} objek terdaftar dengan benar` };
}

/** Read-only health report of a PDF: structure, xref, markers, lock state. */
export async function inspectPdf(bytes: ArrayBuffer): Promise<InspectionItem[]> {
  const items: InspectionItem[] = [];
  items.push({ label: "Ukuran berkas", ok: true, detail: formatBytes(bytes.byteLength) });

  const head = latin1(bytes, 0, Math.min(bytes.byteLength, 1024));
  const version = /%PDF-(\d\.\d)/.exec(head);
  items.push(
    version
      ? { label: "Header PDF", ok: true, detail: `Versi ${version[1]}` }
      : { label: "Header PDF", ok: false, detail: "Header %PDF tidak ditemukan" }
  );

  const tail = latin1(bytes, Math.max(0, bytes.byteLength - 4096), bytes.byteLength);
  items.push(
    tail.includes("%%EOF")
      ? { label: "Penanda akhir", ok: true, detail: "Penanda %%EOF ada" }
      : { label: "Penanda akhir", ok: false, detail: "Penanda %%EOF tidak ditemukan - berkas kemungkinan terpotong" }
  );

  items.push(checkXref(bytes));

  let doc: PDFDocument | null = null;
  try {
    doc = await PDFDocument.load(bytes.slice(0));
    items.push({ label: "Struktur dokumen", ok: true, detail: `Terbaca: ${doc.getPageCount()} halaman` });
  } catch {
    items.push({ label: "Struktur dokumen", ok: false, detail: "Struktur tidak terbaca - perlu diperbaiki" });
  }

  try {
    const q = await qpdfCheck(bytes);
    items.push({ label: "Pemeriksaan qpdf", ok: q.ok, detail: q.detail });
  } catch {
    /* qpdf engine unavailable: keep the other checks */
  }

  if (doc) {
    items.push(
      doc.isEncrypted
        ? { label: "Enkripsi", ok: false, detail: "Terkunci kata sandi - buka kuncinya dulu sebelum mengedit" }
        : { label: "Enkripsi", ok: true, detail: "Tidak terkunci" }
    );
    const title = doc.getTitle()?.trim();
    const author = doc.getAuthor()?.trim();
    items.push({
      label: "Judul & penulis",
      ok: true,
      detail: title || author ? [title, author].filter(Boolean).join(" · ") : "Belum ada judul atau penulis (bisa diisi di alat Metadata)",
    });
  }
  return items;
}
