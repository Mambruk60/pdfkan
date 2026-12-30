import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Switch } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { sanitizePdf, type SanitizeOptions } from "../lib/sanitize";
import { baseName } from "../lib/utils";

const DEFAULT_OPTIONS: SanitizeOptions = {
  metadata: true,
  attachments: true,
  scripts: true,
  annotations: true,
  thumbnails: true,
};

const OPTION_DEFS: Array<{ key: keyof SanitizeOptions; title: string; desc: string }> = [
  {
    key: "metadata",
    title: "Metadata & XMP",
    desc: "Judul, penulis, subjek, kata kunci, tanggal, dan metadata XMP.",
  },
  { key: "attachments", title: "Lampiran", desc: "Berkas lain yang tertanam di dalam PDF." },
  {
    key: "scripts",
    title: "JavaScript & aksi otomatis",
    desc: "Skrip dokumen, OpenAction, dan aksi otomatis halaman.",
  },
  {
    key: "annotations",
    title: "Anotasi & formulir",
    desc: "Komentar dan link dihapus; formulir diratakan lebih dulu bila memungkinkan.",
  },
  { key: "thumbnails", title: "Thumbnail halaman", desc: "Pratinjau mini yang tersimpan di dalam berkas." },
];

export default function SanitizeTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [options, setOptions] = useState<SanitizeOptions>(DEFAULT_OPTIONS);
  const [name, setName] = useState("clean");
  const [info, setInfo] = useState<string | null>(null);
  const { busy, result, run, reset } = useProcessor({ id: "sanitize-pdf", name: "Bersihkan PDF" });

  useEffect(() => {
    if (file) setName(`${baseName(file.name)}-clean`);
  }, [file]);

  const setOption = (key: keyof SanitizeOptions, value: boolean) =>
    setOptions((prev) => ({ ...prev, [key]: value }));

  const anySelected = Object.values(options).some(Boolean);

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (!anySelected) throw new Error("Pilih minimal satu hal yang ingin dibersihkan");
      const res = await sanitizePdf(file.bytes, options);
      const parts: string[] = [];
      if (options.metadata) parts.push("metadata dibersihkan");
      if (options.attachments) parts.push(`${res.attachmentsRemoved} lampiran dihapus`);
      if (options.scripts) parts.push(`${res.scriptsRemoved} skrip/aksi dihapus`);
      if (options.annotations) {
        parts.push(
          `${res.annotationsRemoved} anotasi dihapus` +
            (res.fieldsFlattened > 0 ? `, ${res.fieldsFlattened} kolom formulir diratakan` : "")
        );
      }
      if (options.thumbnails) parts.push(`${res.thumbnailsRemoved} thumbnail dihapus`);
      setInfo(`${parts.join(" · ")}.`);
      return {
        name: `${name.trim() || `${baseName(file.name)}-clean`}.pdf`,
        mime: "application/pdf",
        bytes: res.bytes,
      };
    });

  return (
    <ToolPage
      title="Bersihkan PDF"
      description="Hapus metadata, lampiran, JavaScript, anotasi, dan thumbnail tersembunyi. Isi halaman tetap utuh."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || !anySelected} loading={busy} onClick={process}>
          Bersihkan PDF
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
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Yang dibersihkan</p>
          <div className="space-y-2">
            {OPTION_DEFS.map((o) => (
              <div
                key={o.key}
                className="flex items-center justify-between gap-4 rounded-md border border-border bg-surface px-3.5 py-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{o.title}</div>
                  <div className="text-xs text-muted">{o.desc}</div>
                </div>
                <Switch checked={options[o.key]} onChange={(v) => setOption(o.key, v)} label={o.title} />
              </div>
            ))}
          </div>
          <p className="rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
            Pembersihan bersifat permanen pada berkas hasil; berkas asli tidak diubah. Tampilan halaman tidak
            diubah, kecuali formulir yang diratakan sebelum kolomnya dihapus.
          </p>
          {info ? <p className="text-sm text-muted">{info}</p> : null}
          <Field label="Nama berkas keluaran" htmlFor="sanitize-name">
            <Input id="sanitize-name" value={name} onChange={(e) => setName(e.target.value)} />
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
          icon={<ShieldAlert className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk memeriksa dan membersihkan data tersembunyi"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
