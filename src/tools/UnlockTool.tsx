import { useState } from "react";
import { LockOpen } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { QpdfError, qpdfDecrypt } from "../lib/engines/qpdf";
import { baseName } from "../lib/utils";

export default function UnlockTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [password, setPassword] = useState("");
  const [name, setName] = useState("unlocked");
  const { busy, result, run, reset } = useProcessor({ id: "unlock", name: "Buka kunci PDF" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (!password) throw new Error("Tulis kata sandi dokumennya");
      let bytes: Uint8Array;
      try {
        // qpdf verifies the password strictly and writes a clean decrypted file.
        bytes = await qpdfDecrypt(file.bytes, password);
      } catch (err) {
        if (err instanceof QpdfError && err.code === "INVALID_PASSWORD") {
          throw new Error(`Gagal membuka ${file.name}: kata sandi salah?`);
        }
        // qpdf could not handle the file: fall back to pdf-lib.
        try {
          const doc = await PDFDocument.load(file.bytes, { password });
          bytes = await doc.save();
        } catch {
          throw new Error(`Gagal membuka ${file.name}: kata sandi salah?`);
        }
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-unlocked`}.pdf`,
        mime: "application/pdf",
        bytes,
      };
    });

  return (
    <ToolPage
      title="Buka kunci PDF"
      description="Hapus kata sandi yang kamu tahu dari berkasmu sendiri. Semuanya berjalan lokal."
      action={
        result ? undefined : (
          <Button className="w-full" disabled={!file || password.length === 0} loading={busy} onClick={process}>
            Buka kunci PDF
          </Button>
        )
      }
    >
      {file ? (
        <>
          <Field label="Kata sandi dokumen" htmlFor="unlock-pw">
            <Input id="unlock-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" />
          </Field>
          <Field label="Nama berkas keluaran" htmlFor="unlock-name">
            <Input id="unlock-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
                setPassword("");
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<LockOpen className="h-6 w-6" />}
          title="Pilih PDF terkunci"
          hint="Ketuk untuk memilih berkas"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
