import { useEffect, useState } from "react";
import { ScanLine } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented, Select } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { addSearchableOcr } from "../lib/ocrPdf";
import type { OcrLang } from "../lib/ocr";
import { baseName } from "../lib/utils";

export default function OcrPdfTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [quality, setQuality] = useState("2");
  const [lang, setLang] = useState<OcrLang>("eng");
  const [clean, setClean] = useState(true);
  const [name, setName] = useState("searchable");
  const [progress, setProgress] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "ocr-pdf", name: "OCR Searchable PDF" });

  useEffect(() => {
    if (file) setName(`${baseName(file.name)}-searchable`);
  }, [file]);

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const scale = parseFloat(quality) || 2;
      try {
        const res = await addSearchableOcr(file.bytes, { scale, lang, clean, onProgress: setProgress });
        setInfo(
          `${res.ocrPages} halaman diberi lapisan teks · ${res.words} kata ditambahkan` +
            (res.skippedPages > 0 ? ` · ${res.skippedPages} halaman sudah punya teks` : "") +
            "."
        );
        return {
          name: `${name.trim() || `${baseName(file.name)}-searchable`}.pdf`,
          mime: "application/pdf",
          bytes: res.bytes,
        };
      } finally {
        setProgress(null);
      }
    });

  return (
    <ToolPage
      title="OCR Searchable PDF"
      description="Tambahkan lapisan teks tak terlihat ke PDF hasil pindaian agar bisa dicari dan disalin, tanpa mengubah tampilan halamannya."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
          Buat PDF searchable
        </Button>
      )}
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
            onRemove={() => {
              resetFile();
              reset();
              setInfo(null);
            }}
          />
          <p className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
            OCR berjalan lokal dengan model bahasa pilihanmu di perangkat. Halaman yang sudah punya lapisan teks
            dibiarkan utuh; gambar halaman tidak diubah atau dirasterisasi ulang.
          </p>
          <Segmented<OcrLang>
            label="Bahasa OCR"
            value={lang}
            onChange={setLang}
            options={[
              { value: "eng", label: "Inggris" },
              { value: "ind", label: "Indonesia" },
              { value: "eng+ind", label: "Inggris + Indonesia" },
            ]}
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} className="accent-accent-strong" />
            Rapikan pindaian (luruskan &amp; pertegas)
          </label>
          <Field label="Kualitas OCR" htmlFor="ocr-pdf-quality">
            <Select id="ocr-pdf-quality" value={quality} onChange={(e) => setQuality(e.target.value)}>
              <option value="2">Standar (144 DPI)</option>
              <option value="2.75">Tinggi (198 DPI)</option>
            </Select>
          </Field>
          {progress ? (
            <p role="status" className="font-mono text-xs text-accent-strong">
              {progress}
            </p>
          ) : null}
          {info ? <p className="text-sm text-muted">{info}</p> : null}
          <Field label="Nama berkas keluaran" htmlFor="ocr-pdf-name">
            <Input id="ocr-pdf-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
                setInfo(null);
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<ScanLine className="h-6 w-6" />}
          title="Pilih PDF pindaian"
          hint="Ketuk untuk menambahkan lapisan teks yang bisa dicari"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
