import { useState } from "react";
import { LayoutTemplate } from "lucide-react";
import { Button, Field, Input, Segmented } from "../components/ui";
import { ResultCard, ToolPage } from "../tools/shared";
import { useProcessor } from "../tools/useProcessor";
import { makeCertificate, makeLetter, makeReceipt } from "../lib/creator";

type Tpl = "letter" | "certificate" | "receipt";

const today = () => new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

const textareaClass =
  "min-h-28 w-full rounded-md border border-input bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-muted focus:border-transparent focus:outline-2 focus:outline-focus";

export function CreatePage() {
  const [tpl, setTpl] = useState<Tpl>("letter");
  const { busy, result, run, reset } = useProcessor({ id: "create", name: "Buat PDF" });

  // Surat
  const [title, setTitle] = useState("Surat Keterangan");
  const [number, setNumber] = useState("");
  const [date, setDate] = useState(today());
  const [recipient, setRecipient] = useState("");
  const [body, setBody] = useState("");
  const [sender, setSender] = useState("");
  // Sertifikat
  const [certTitle, setCertTitle] = useState("Sertifikat Penghargaan");
  const [certName, setCertName] = useState("");
  const [certDesc, setCertDesc] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  // Kwitansi
  const [rNumber, setRNumber] = useState("");
  const [rFrom, setRFrom] = useState("");
  const [rAmount, setRAmount] = useState("");
  const [rFor, setRFor] = useState("");
  const [rDate, setRDate] = useState(today());
  const [rReceiver, setRReceiver] = useState("");

  const generate = () =>
    run(async () => {
      if (tpl === "letter") {
        if (!body.trim()) throw new Error("Isi surat belum diisi");
        return makeLetter({ title, number, date, recipient, body, sender });
      }
      if (tpl === "certificate") {
        if (!certName.trim()) throw new Error("Nama penerima belum diisi");
        return makeCertificate({ title: certTitle, name: certName, description: certDesc, issuer: certIssuer, date });
      }
      if (!rFor.trim() || !rAmount.trim()) throw new Error("Jumlah dan keperluan kwitansi belum diisi");
      return makeReceipt({ number: rNumber, from: rFrom, amount: rAmount, forText: rFor, date: rDate, receiver: rReceiver });
    });

  return (
    <ToolPage
      title="Buat PDF"
      description="Susun surat, sertifikat, atau kwitansi dari template. Semuanya dibuat di perangkatmu."
      action={
        result ? undefined : (
          <Button className="w-full" loading={busy} onClick={generate}>
            <LayoutTemplate className="h-4 w-4" aria-hidden /> Buat PDF
          </Button>
        )
      }
    >
      {result ? (
        <ResultCard result={result} onReset={() => reset()} />
      ) : (
        <>
          <Segmented<Tpl>
            label="Template"
            value={tpl}
            onChange={setTpl}
            options={[
              { value: "letter", label: "Surat", sub: "A4 · kop & isi" },
              { value: "certificate", label: "Sertifikat", sub: "A4 lanskap" },
              { value: "receipt", label: "Kwitansi", sub: "A4 · bukti bayar" },
            ]}
          />

          {tpl === "letter" ? (
            <>
              <Field label="Judul surat" htmlFor="cr-title">
                <Input id="cr-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-3">
                <div className="min-w-[180px] flex-1">
                  <Field label="Nomor surat" htmlFor="cr-number" hint="Opsional">
                    <Input id="cr-number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="001/SK/2026" />
                  </Field>
                </div>
                <div className="min-w-[180px] flex-1">
                  <Field label="Tanggal" htmlFor="cr-date">
                    <Input id="cr-date" value={date} onChange={(e) => setDate(e.target.value)} />
                  </Field>
                </div>
              </div>
              <Field label="Kepada" htmlFor="cr-recipient">
                <Input id="cr-recipient" value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Nama penerima" />
              </Field>
              <Field label="Isi surat" htmlFor="cr-body">
                <textarea id="cr-body" className={textareaClass} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Tulis isi surat di sini..." />
              </Field>
              <Field label="Pengirim / penanda tangan" htmlFor="cr-sender" hint="Boleh lebih dari satu baris.">
                <Input id="cr-sender" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="Nama penanda tangan" />
              </Field>
            </>
          ) : null}

          {tpl === "certificate" ? (
            <>
              <Field label="Judul sertifikat" htmlFor="cr-cert-title">
                <Input id="cr-cert-title" value={certTitle} onChange={(e) => setCertTitle(e.target.value)} />
              </Field>
              <Field label="Nama penerima" htmlFor="cr-cert-name">
                <Input id="cr-cert-name" value={certName} onChange={(e) => setCertName(e.target.value)} placeholder="Nama lengkap" />
              </Field>
              <Field label="Keterangan" htmlFor="cr-cert-desc">
                <textarea
                  id="cr-cert-desc"
                  className={textareaClass}
                  value={certDesc}
                  onChange={(e) => setCertDesc(e.target.value)}
                  placeholder="Atas partisipasinya dalam..."
                />
              </Field>
              <div className="flex flex-wrap gap-3">
                <div className="min-w-[180px] flex-1">
                  <Field label="Penerbit" htmlFor="cr-cert-issuer">
                    <Input id="cr-cert-issuer" value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} placeholder="Nama lembaga" />
                  </Field>
                </div>
                <div className="min-w-[180px] flex-1">
                  <Field label="Tanggal" htmlFor="cr-cert-date">
                    <Input id="cr-cert-date" value={date} onChange={(e) => setDate(e.target.value)} />
                  </Field>
                </div>
              </div>
            </>
          ) : null}

          {tpl === "receipt" ? (
            <>
              <Field label="Nomor kwitansi" htmlFor="cr-r-number" hint="Opsional">
                <Input id="cr-r-number" value={rNumber} onChange={(e) => setRNumber(e.target.value)} placeholder="KW/001/2026" />
              </Field>
              <Field label="Sudah terima dari" htmlFor="cr-r-from">
                <Input id="cr-r-from" value={rFrom} onChange={(e) => setRFrom(e.target.value)} placeholder="Nama pembayar" />
              </Field>
              <div className="flex flex-wrap gap-3">
                <div className="min-w-[180px] flex-1">
                  <Field label="Jumlah" htmlFor="cr-r-amount">
                    <Input id="cr-r-amount" value={rAmount} onChange={(e) => setRAmount(e.target.value)} placeholder="Rp 1.500.000" />
                  </Field>
                </div>
                <div className="min-w-[180px] flex-1">
                  <Field label="Tanggal" htmlFor="cr-r-date">
                    <Input id="cr-r-date" value={rDate} onChange={(e) => setRDate(e.target.value)} />
                  </Field>
                </div>
              </div>
              <Field label="Untuk pembayaran" htmlFor="cr-r-for">
                <Input id="cr-r-for" value={rFor} onChange={(e) => setRFor(e.target.value)} placeholder="Jasa desain undangan" />
              </Field>
              <Field label="Penerima" htmlFor="cr-r-receiver">
                <Input id="cr-r-receiver" value={rReceiver} onChange={(e) => setRReceiver(e.target.value)} placeholder="Nama penerima uang" />
              </Field>
            </>
          ) : null}
        </>
      )}
    </ToolPage>
  );
}
