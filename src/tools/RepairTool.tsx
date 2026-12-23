import { useState } from "react";
import { Wrench } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { pdfJsPageCount, renderPages } from "../lib/pdf";
import { baseName } from "../lib/utils";

export default function RepairTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [name, setName] = useState("repaired");
  const [salvaged, setSalvaged] = useState(false);
  const { busy, result, run, reset } = useProcessor({ id: "repair", name: "Perbaiki PDF" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const outName = name.trim() || `${baseName(file.name)}-repaired`;
      let bytes: Uint8Array;
      try {
        const doc = await PDFDocument.load(file.bytes, {
          ignoreEncryption: true,
          throwOnInvalidObject: false,
          warnOnInvalidObjects: false,
        });
        bytes = await doc.save({ useObjectStreams: false, rewrite: true });
        setSalvaged(false);
      } catch {
        // Last resort: pdf.js often still reads what pdf-lib cannot.
        // The content survives as page images - text is no longer selectable.
        const count = await pdfJsPageCount(file.bytes);
        if (count === 0) throw new Error(`${file.name} tidak bisa dibaca sama sekali`);
        const canvases = await renderPages(
          file.bytes,
          Array.from({ length: count }, (_, i) => i + 1),
          1.5
        );
        const out = await PDFDocument.create();
        for (const c of canvases) {
          const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.85));
          const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
          const page = out.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
        bytes = await out.save();
        setSalvaged(true);
      }
      return { name: `${outName}.pdf`, mime: "application/pdf", bytes };
    });

  return (
    <ToolPage
      title="Perbaiki PDF"
      description="Bangun ulang struktur internal berkas dari nol. Banyak berkas rusak jadi bisa dibaca lagi."
      action={
        result ? undefined : (
          <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
            Perbaiki PDF
          </Button>
        )
      }
    >
      {file ? (
        <>
          <div className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm text-warning">
            <strong className="mb-1 block text-[11px] uppercase tracking-wider">Cara kerjanya</strong>
            pdfkan membaca ulang dokumen, membangun ulang tabel cross-reference dan menulis berkas baru. Kalau
            berkas terlalu rusak untuk dibangun ulang tanpa kehilangan teks, halaman diselamatkan sebagai gambar.
          </div>
          <Field label="Nama berkas keluaran" htmlFor="repair-name">
            <Input id="repair-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {salvaged && result ? (
            <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning" role="status">
              Berkas terlalu rusak untuk dibangun ulang tanpa kehilangan teks - halaman disimpan sebagai gambar.
            </p>
          ) : null}
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); setSalvaged(false); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Wrench className="h-6 w-6" />}
          title="Pilih PDF yang rusak"
          hint="Ketuk untuk memilih berkas lokal"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
