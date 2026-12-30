import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Switch } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf } from "../lib/pdf";
import { baseName } from "../lib/utils";

type Perms = {
  print: boolean;
  copy: boolean;
  modify: boolean;
  annotate: boolean;
  forms: boolean;
  assemble: boolean;
  accessibility: boolean;
};

const DEFAULT_PERMS: Perms = {
  print: true,
  copy: false,
  modify: false,
  annotate: false,
  forms: true,
  assemble: false,
  accessibility: true,
};

const OPTIONS: Array<{ key: keyof Perms; title: string; desc: string }> = [
  { key: "print", title: "Izinkan mencetak", desc: "Pembaca boleh mencetak dokumen dengan resolusi tinggi." },
  { key: "copy", title: "Izinkan menyalin teks & gambar", desc: "Menyalin atau mengekstrak isi ke aplikasi lain." },
  { key: "modify", title: "Izinkan mengubah isi", desc: "Mengubah teks, gambar, atau konten halaman." },
  { key: "annotate", title: "Izinkan anotasi", desc: "Menambah komentar, coretan, atau sorotan." },
  { key: "forms", title: "Izinkan mengisi formulir", desc: "Mengisi kolom formulir dan menandatangani." },
  { key: "assemble", title: "Izinkan menyusun halaman", desc: "Memutar, menghapus, menyisipkan, atau memisah halaman." },
  { key: "accessibility", title: "Izinkan aksesibilitas", desc: "Pembaca layar dan alat bantu tetap bisa mengekstrak teks." },
];

export default function RestrictTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [owner, setOwner] = useState("");
  const [confirm, setConfirm] = useState("");
  const [openPassword, setOpenPassword] = useState("");
  const [perms, setPerms] = useState<Perms>(DEFAULT_PERMS);
  const [name, setName] = useState("restricted");
  const { busy, result, run, reset } = useProcessor({ id: "restrict-pdf", name: "Batasi PDF" });

  const match = owner.length > 0 && owner === confirm;
  const setPerm = (key: keyof Perms, value: boolean) => setPerms((p) => ({ ...p, [key]: value }));

  useEffect(() => {
    if (file) setName(`${baseName(file.name)}-restricted`);
  }, [file]);

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (!match) throw new Error("Kedua kata sandi pemilik tidak cocok");
      const doc = await loadPdf(file.bytes);
      if ((doc as unknown as { isEncrypted?: boolean }).isEncrypted) {
        throw new Error(`${file.name} sudah terkunci - pakai Buka Kunci dulu`);
      }
      doc.encrypt({
        ownerPassword: owner,
        userPassword: openPassword || undefined,
        permissions: {
          printing: perms.print ? "highResolution" : false,
          copying: perms.copy,
          modifying: perms.modify,
          annotating: perms.annotate,
          fillingForms: perms.forms,
          documentAssembly: perms.assemble,
          contentAccessibility: perms.accessibility,
        },
      });
      return {
        name: `${name.trim() || `${baseName(file.name)}-restricted`}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Batasi PDF"
      description="Kunci izin cetak, salin, dan ubah dengan kata sandi pemilik. Pembaca tetap bisa membuka dokumen tanpa kata sandi bila kolom kata sandi buka dikosongkan."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || !match} loading={busy} onClick={process}>
          Terapkan pembatasan
        </Button>
      )}
    >
      {file ? (
        <>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label="Kata sandi pemilik (wajib)" htmlFor="restrict-owner">
              <Input
                id="restrict-owner"
                type="password"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                autoComplete="new-password"
              />
            </Field>
            <Field
              label="Konfirmasi kata sandi pemilik"
              htmlFor="restrict-confirm"
              error={confirm && owner !== confirm ? "Kata sandi tidak cocok" : undefined}
            >
              <Input
                id="restrict-confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </Field>
          </div>
          <Field
            label="Kata sandi buka dokumen (opsional)"
            htmlFor="restrict-open"
            hint="Kosongkan agar siapa pun bisa membuka dokumen, tetapi tetap terikat izin di bawah."
          >
            <Input
              id="restrict-open"
              type="password"
              value={openPassword}
              onChange={(e) => setOpenPassword(e.target.value)}
              autoComplete="new-password"
            />
          </Field>

          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Izin untuk pembaca</p>
          <div className="space-y-2">
            {OPTIONS.map((o) => (
              <div
                key={o.key}
                className="flex items-center justify-between gap-4 rounded-md border border-border bg-surface px-3.5 py-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{o.title}</div>
                  <div className="text-xs text-muted">{o.desc}</div>
                </div>
                <Switch checked={perms[o.key]} onChange={(v) => setPerm(o.key, v)} label={o.title} />
              </div>
            ))}
          </div>

          <Field label="Nama berkas keluaran" htmlFor="restrict-name">
            <Input id="restrict-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
            Simpan kata sandi pemilik baik-baik. Tanpa kata sandi itu, izin dokumen tidak bisa diubah lagi.
          </p>
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<ShieldCheck className="h-6 w-6" />}
          title="Pilih PDF"
          hint="Ketuk untuk mengatur izin dokumen"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
