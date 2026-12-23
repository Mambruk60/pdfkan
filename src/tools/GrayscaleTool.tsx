import { useState } from "react";
import { Contrast } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf, renderPages } from "../lib/pdf";
import { baseName } from "../lib/utils";

export default function GrayscaleTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [name, setName] = useState("grayscale");
  const { busy, result, run, reset } = useProcessor({ id: "grayscale", name: "Hitam Putih" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const src = await loadPdf(file.bytes);
      const count = src.getPageCount();
      const canvases = await renderPages(
        file.bytes,
        Array.from({ length: count }, (_, i) => i + 1),
        1.5
      );
      const out = await PDFDocument.create();
      for (let i = 0; i < canvases.length; i++) {
        const c = canvases[i];
        const gray = document.createElement("canvas");
        gray.width = c.width;
        gray.height = c.height;
        const ctx = gray.getContext("2d")!;
        ctx.filter = "grayscale(1)";
        ctx.drawImage(c, 0, 0);
        const blob = await new Promise<Blob>((res) => gray.toBlob((b) => res(b!), "image/jpeg", 0.85));
        const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
        const { width, height } = src.getPage(i).getSize();
        const page = out.addPage([width, height]);
        page.drawImage(img, { x: 0, y: 0, width, height });
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-grayscale`}.pdf`,
        mime: "application/pdf",
        bytes: await out.save(),
      };
    });

  return (
    <ToolPage
      title="Hitam Putih"
      description="Ubah setiap halaman jadi hitam putih untuk hemat tinta. Halaman menjadi gambar, jadi teks tidak bisa dipilih lagi."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Ubah ke hitam putih
        </Button>
      )}
    >
      {file ? (
        <>
          <Field label="Nama berkas keluaran" htmlFor="gray-name">
            <Input id="gray-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Contrast className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai menghitamputihkan"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
