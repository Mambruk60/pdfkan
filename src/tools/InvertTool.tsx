import { useState } from "react";
import { Moon } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { rasterizePdf } from "../lib/pdf";
import { baseName } from "../lib/utils";

export default function InvertTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [name, setName] = useState("dark");
  const { busy, result, run, reset } = useProcessor({ id: "invert-pdf", name: "Mode Gelap PDF" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const bytes = await rasterizePdf(file.bytes, 1.5, 0.85, "invert(1) hue-rotate(180deg)");
      return {
        name: `${name.trim() || `${baseName(file.name)}-dark`}.pdf`,
        mime: "application/pdf",
        bytes,
      };
    });

  return (
    <ToolPage
      title="Mode Gelap PDF"
      description="Balik warna halaman jadi gelap agar nyaman dibaca malam hari. Halaman menjadi gambar, jadi teks tidak bisa dipilih lagi."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Ubah ke mode gelap
        </Button>
      )}
    >
      {file ? (
        <>
          <Field label="Nama berkas keluaran" htmlFor="dark-name">
            <Input id="dark-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Moon className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mengubah halaman menjadi mode gelap"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
