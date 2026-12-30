import { useEffect, useState } from "react";
import { Download, Image as ImageIcon } from "lucide-react";
import { zipSync } from "fflate";
import { Dropzone } from "../components/Dropzone";
import { Button, Skeleton } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { extractImages, type ExtractedImage } from "../lib/pdf";
import { optimizePng } from "../lib/engines/oxipng";
import { turunloadBlob } from "../lib/utils";

export default function ExtractImagesTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [images, setImages] = useState<ExtractedImage[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const { busy, result, run, reset } = useProcessor({ id: "extract-images", name: "Ekstrak Gambar" });

  useEffect(() => {
    const next = images.map((i) => URL.createObjectURL(i.blob));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [images]);

  const extract = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const found = await extractImages(file.bytes);
      if (found.length === 0) throw new Error("Tidak ada gambar di dalam PDF ini");
      setImages(found);
      const zip: Record<string, Uint8Array> = {};
      for (let i = 0; i < found.length; i++) {
        const png = new Uint8Array(await found[i].blob.arrayBuffer());
        zip[`image-${String(i + 1).padStart(3, "0")}.png`] = await optimizePng(png);
      }
      return { name: "extracted-images.zip", mime: "application/zip", bytes: zipSync(zip) };
    });

  return (
    <ToolPage
      title="Ekstrak Gambar"
      description="Temukan gambar asli di dalam PDF dan simpan sebagai PNG."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file} loading={busy} onClick={extract}>
          Ekstrak gambar
        </Button>
      )}
    >
      {file ? (
        <>
          {busy && images.length === 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="status" aria-label="Mengekstrak gambar">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="aspect-square" />
              ))}
            </div>
          ) : null}
          {images.length > 0 ? (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                {images.length} gambar ditemukan
              </p>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {images.map((img, i) => (
                  <li key={img.id} className="overflow-hidden rounded-md border border-border bg-surface">
                    <img src={urls[i]} alt={`Gambar hasil ekstrak ${i + 1}`} className="h-28 w-full object-contain p-2" />
                    <div className="flex items-center justify-between border-t border-border px-2 py-1.5 text-[11px] text-muted">
                      <span>
                        {img.width}×{img.height}
                      </span>
                      <button
                        aria-label={`Unduh gambar ${i + 1}`}
                        className="text-accent-strong hover:text-text"
                        onClick={() => turunloadBlob(img.blob, `image-${String(i + 1).padStart(3, "0")}.png`)}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); setImages([]); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<ImageIcon className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mencari gambar"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
