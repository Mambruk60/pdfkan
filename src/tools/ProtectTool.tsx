import { useState } from "react";
import { Shield } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf } from "../lib/pdf";
import { baseName } from "../lib/utils";

export default function ProtectTool() {
  const { file, onFiles } = useSingleFile();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [name, setName] = useState("protected");
  const { busy, result, run, reset } = useProcessor({ id: "protect", name: "Protect PDF" });
  const match = password.length > 0 && password === confirm;

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      if (!match) throw new Error("The two passwords do not match");
      setName(`${baseName(file.name)}-protected`);
      const doc = await loadPdf(file.bytes);
      if ((doc as unknown as { isEncrypted?: boolean }).isEncrypted) {
        throw new Error(`${file.name} is already locked - use Unlock first`);
      }
      doc.encrypt({ userPassword: password, ownerPassword: password });
      return {
        name: `${name.trim() || `${baseName(file.name)}-protected`}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Protect PDF"
      description="Lock the document with a password. AES-256, done on your device."
      action={
        result ? undefined : (
          <Button className="w-full" disabled={!file || !match} loading={busy} onClick={process}>
            Encrypt &amp; save
          </Button>
        )
      }
    >
      {file ? (
        <>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label="New password" htmlFor="protect-pw">
              <Input id="protect-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            </Field>
            <Field label="Confirm password" htmlFor="protect-confirm" error={confirm && password !== confirm ? "Passwords do not match" : undefined}>
              <Input id="protect-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            </Field>
          </div>
          <Field label="Output filename" htmlFor="protect-name">
            <Input id="protect-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
            There is no password recovery. Keep it somewhere safe.
          </p>
          {result ? <ResultCard result={result} onReset={() => reset()} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Shield className="h-6 w-6" />}
          title="Select PDF"
          hint="Tap to choose the file to lock"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
