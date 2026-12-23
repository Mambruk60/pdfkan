import { useState } from "react";
import { PencilLine } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf } from "../lib/pdf";
import { useSettings } from "../lib/settings";
import { baseName } from "../lib/utils";

type Meta = { title: string; author: string; subject: string; keywords: string; creator: string; producer: string };

const EMPTY: Meta = { title: "", author: "", subject: "", keywords: "", creator: "", producer: "" };

export default function MetadataTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const { settings } = useSettings();
  const [meta, setMeta] = useState<Meta>(EMPTY);
  const [name, setName] = useState("metadata");
  const { busy, result, run, reset } = useProcessor({ id: "metadata", name: "Metadata" });

  const set = (k: keyof Meta) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setMeta((m) => ({ ...m, [k]: e.target.value }));

  const pick = async (files: File[]) => {
    await onFiles(files);
    const f = files[0];
    if (!f) return;
    try {
      const doc = await loadPdf(await f.arrayBuffer());
      setMeta({
        title: doc.getTitle() ?? "",
        author: doc.getAuthor() ?? settings.defaultAuthor,
        subject: doc.getSubject() ?? "",
        keywords: doc.getKeywords() ?? "",
        creator: doc.getCreator() ?? "",
        producer: doc.getProducer() ?? "",
      });
      setName(`${baseName(f.name)}-metadata`);
    } catch {
      /* unreadable file: dropzone shows the error through the processor ke belakang */
    }
  };

  const apply = (wipe: boolean) =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const doc = await loadPdf(file.bytes);
      const v = wipe ? EMPTY : meta;
      doc.setTitle(v.title);
      doc.setAuthor(v.author || settings.defaultAuthor);
      doc.setSubject(v.subject);
      doc.setKeywords(v.keywords ? v.keywords.split(",").map((s) => s.trim()) : []);
      doc.setCreator(v.creator);
      doc.setProducer(v.producer);
      return {
        name: `${name.trim() || "metadata"}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  const fields: Array<[keyof Meta, string, string]> = [
    ["title", "Title", "Document title"],
    ["author", "Author", settings.defaultAuthor || "Your name"],
    ["subject", "Subject", "What it is about"],
    ["keywords", "Keywords", "comma, separated"],
    ["creator", "Creator", "Tool that made it"],
    ["producer", "Producer", "Engine that produced it"],
  ];

  return (
    <ToolPage
      title="Metadata"
      description="Lihat dan ubah data pribadi di berkas - atau bersihkan semuanya."
      action={result ? undefined : (
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={!file} loading={busy} onClick={() => apply(true)}>
            Bersihkan semua
          </Button>
          <Button className="flex-1" disabled={!file} loading={busy} onClick={() => apply(false)}>
            Terapkan perubahan
          </Button>
        </div>
      )}
    >
      {file ? (
        <>
          <div className="grid gap-x-4 sm:grid-cols-2">
            {fields.map(([key, label, placeholder]) => (
              <Field key={key} label={label} htmlFor={`meta-${key}`}>
                <Input id={`meta-${key}`} value={meta[key]} onChange={set(key)} placeholder={placeholder} />
              </Field>
            ))}
          </div>
          <Field label="Nama berkas keluaran" htmlFor="meta-name">
            <Input id="meta-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => { reset(); resetFile(); }} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<PencilLine className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mulai mengubah metadata"
          onFiles={pick}
        />
      )}
    </ToolPage>
  );
}
