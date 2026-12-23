import { useState } from "react";
import { LockOpen } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input } from "../components/ui";
import { ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { baseName } from "../lib/utils";

export default function UnlockTool() {
  const { file, onFiles } = useSingleFile();
  const [password, setPassword] = useState("");
  const [name, setName] = useState("unlocked");
  const { busy, result, run, reset } = useProcessor({ id: "unlock", name: "Unlock PDF" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Choose a PDF first");
      if (!password) throw new Error("Type the document's password");
      let doc;
      try {
        doc = await PDFDocument.load(file.bytes, { password });
      } catch {
        throw new Error(`Could not open ${file.name}: wrong password?`);
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-unlocked`}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Unlock PDF"
      description="Remove a password you know from your own file. Everything happens locally."
      action={
        result ? undefined : (
          <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
            Unlock PDF
          </Button>
        )
      }
    >
      {file ? (
        <>
          <Field label="Document password" htmlFor="unlock-pw">
            <Input id="unlock-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" />
          </Field>
          <Field label="Output filename" htmlFor="unlock-name">
            <Input id="unlock-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? <ResultCard result={result} onReset={() => reset()} /> : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<LockOpen className="h-6 w-6" />}
          title="Select locked PDF"
          hint="Tap to browse files"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
