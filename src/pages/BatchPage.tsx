import { useRef, useState } from "react";
import { Download, FileText, ListChecks, Trash2 } from "lucide-react";
import { zipSync } from "fflate";
import { Dropzone } from "../components/Dropzone";
import { Button, IconButton, Segmented } from "../components/ui";
import { useToast } from "../components/Toast";
import { ResultCard, ToolPage } from "../tools/shared";
import { BATCH_OPS, runBatchOp, uniqueName, type BatchOp, type BatchOutput } from "../lib/batch";
import { formatBytes, turunloadBytes } from "../lib/utils";

type Item = {
  id: string;
  name: string;
  bytes: ArrayBuffer;
  status: "queued" | "running" | "done" | "error";
  message?: string;
  output?: BatchOutput;
};

export function BatchPage() {
  const [op, setOp] = useState<BatchOp>("teks");
  const [items, setItems] = useState<Item[]>([]);
  const [running, setRunning] = useState(false);
  const [zip, setZip] = useState<{ bytes: Uint8Array; count: number; failed: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const addFiles = async (files: File[]) => {
    if (running) return;
    const skipped: string[] = [];
    const next: Item[] = [];
    for (const f of files) {
      if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
        skipped.push(f.name);
        continue;
      }
      next.push({ id: crypto.randomUUID(), name: f.name, bytes: await f.arrayBuffer(), status: "queued" });
    }
    if (next.length > 0) {
      setItems((prev) => [...prev, ...next]);
      setZip(null);
    }
    if (skipped.length > 0) toast("error", `Bukan PDF yang bisa dibaca: ${skipped.join(", ")}`);
  };

  const patch = (id: string, p: Partial<Item>) => setItems((prev) => prev.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const resetStatuses = () =>
    setItems((prev) => prev.map((x) => ({ ...x, status: "queued" as const, message: undefined, output: undefined })));

  const run = async () => {
    if (running || items.length === 0) return;
    setRunning(true);
    setZip(null);
    resetStatuses();
    const snapshot = items;
    const outs: BatchOutput[] = [];
    const taken = new Set<string>();
    let failed = 0;
    for (const it of snapshot) {
      patch(it.id, { status: "running" });
      try {
        const out = await runBatchOp({ name: it.name, bytes: it.bytes }, op);
        const unique = { ...out, name: uniqueName(out.name, taken) };
        outs.push(unique);
        patch(it.id, { status: "done", output: unique });
      } catch (e) {
        failed++;
        patch(it.id, { status: "error", message: e instanceof Error ? e.message : "Gagal diproses" });
      }
    }
    setRunning(false);
    if (outs.length > 0) {
      const files: Record<string, Uint8Array> = {};
      for (const o of outs) files[o.name] = o.bytes;
      setZip({ bytes: zipSync(files), count: outs.length, failed });
      if (failed > 0) toast("error", `${failed} berkas gagal diproses`);
    } else if (failed > 0) {
      toast("error", "Semua berkas gagal diproses");
    }
  };

  return (
    <ToolPage
      title="Batch"
      description="Proses banyak PDF sekaligus di perangkat ini: pilih operasi, tambahkan berkas, lalu jalankan antreannya."
      action={
        items.length > 0 && !zip ? (
          <Button className="w-full" disabled={running} loading={running} onClick={() => void run()}>
            Jalankan batch
          </Button>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <Dropzone
          accept="application/pdf"
          multiple
          icon={<ListChecks className="h-6 w-6" />}
          title="Pilih beberapa PDF"
          hint="Ketuk untuk memilih atau lepas di sini"
          onFiles={addFiles}
        />
      ) : (
        <>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              void addFiles(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={running}>
              Tambah PDF
            </Button>
            <button
              type="button"
              disabled={running}
              className="text-xs text-danger hover:underline disabled:opacity-45"
              onClick={() => {
                setItems([]);
                setZip(null);
              }}
            >
              Hapus semua
            </button>
          </div>

          <Segmented<BatchOp>
            label="Operasi batch"
            value={op}
            onChange={(v) => {
              setOp(v);
              setZip(null);
              if (!running) resetStatuses();
            }}
            options={BATCH_OPS}
          />

          <ul className="space-y-2">
            {items.map((it) => (
              <li key={it.id} className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3.5 py-3">
                <FileText className="h-4 w-4 flex-none text-muted" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{it.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {formatBytes(it.bytes.byteLength)}
                    {it.status === "queued" ? " · menunggu" : null}
                    {it.status === "running" ? " · memproses..." : null}
                    {it.status === "done" ? " · selesai" : null}
                    {it.status === "error" ? ` · gagal: ${it.message ?? "tidak bisa diproses"}` : null}
                  </div>
                </div>
                {it.status === "done" && it.output ? (
                  <IconButton
                    label={`Unduh ${it.output.name}`}
                    onClick={() => turunloadBytes(it.output!.bytes, it.output!.name, it.output!.mime)}
                  >
                    <Download className="h-4 w-4" aria-hidden />
                  </IconButton>
                ) : null}
                <IconButton
                  label={`Hapus ${it.name} dari batch`}
                  disabled={running}
                  onClick={() => {
                    setItems((prev) => prev.filter((x) => x.id !== it.id));
                    setZip(null);
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>

          {zip ? (
            <>
              <p className="text-xs text-muted" role="status">
                {zip.count} berkas selesai{zip.failed > 0 ? ` · ${zip.failed} gagal` : ""} · dijadikan satu ZIP
              </p>
              <ResultCard
                result={{ name: "batch-hasil.zip", mime: "application/zip", bytes: zip.bytes }}
                onReset={() => {
                  setItems([]);
                  setZip(null);
                }}
              />
            </>
          ) : null}
        </>
      )}
    </ToolPage>
  );
}
