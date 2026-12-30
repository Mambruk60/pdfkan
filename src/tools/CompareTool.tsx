import { useState } from "react";
import { Download, FileCheck2, FileDiff } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button } from "../components/ui";
import { FileCard, ToolPage, useSingleFile } from "./shared";
import { buildCompareReport, comparePdfs, type CompareResult } from "../lib/compare";
import { turunloadBytes } from "../lib/utils";

const STATUS_LABEL: Record<string, string> = {
  changed: "Berubah",
  added: "Hanya di PDF kedua",
  removed: "Hanya di PDF pertama",
};

const STATUS_CLASS: Record<string, string> = {
  changed: "border-warning/40 bg-warning/10 text-warning",
  added: "border-accent-strong/40 bg-accent-subtle text-accent-strong",
  removed: "border-danger/40 bg-danger/10 text-danger",
};

export default function CompareTool() {
  const a = useSingleFile();
  const b = useSingleFile();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompareResult | null>(null);

  const pick = (side: typeof a) => async (files: File[]) => {
    await side.onFiles(files);
    setResult(null);
    setError(null);
  };

  const clearOne = (side: typeof a) => {
    side.reset();
    setResult(null);
    setError(null);
  };

  const resetAll = () => {
    a.reset();
    b.reset();
    setResult(null);
    setError(null);
  };

  const compare = async () => {
    if (!a.file || !b.file || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await comparePdfs(a.file.bytes, b.file.bytes));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membandingkan PDF");
    } finally {
      setBusy(false);
    }
  };

  const changed = result ? result.pages.filter((p) => p.status !== "same") : [];

  return (
    <ToolPage
      title="Bandingkan PDF"
      description="Bandingkan dua PDF halaman demi halaman berdasarkan lapisan teksnya. Cocok untuk melihat perubahan draf dan revisi."
      action={result ? undefined : (
        <Button className="w-full" disabled={!a.file || !b.file} loading={busy} onClick={compare}>
          Bandingkan PDF
        </Button>
      )}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">PDF pertama (asli)</p>
          {a.file ? (
            <FileCard name={a.file.name} onRemove={() => clearOne(a)} />
          ) : (
            <Dropzone
              accept="application/pdf"
              icon={<FileDiff className="h-6 w-6" />}
              title="Pilih PDF pertama"
              hint="Dokumen asli atau versi lama"
              onFiles={pick(a)}
            />
          )}
        </div>
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">PDF kedua (pembanding)</p>
          {b.file ? (
            <FileCard name={b.file.name} onRemove={() => clearOne(b)} />
          ) : (
            <Dropzone
              accept="application/pdf"
              icon={<FileDiff className="h-6 w-6" />}
              title="Pilih PDF kedua"
              hint="Dokumen baru atau versi revisi"
              onFiles={pick(b)}
            />
          )}
        </div>
      </div>

      {error ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      ) : null}

      {result ? (
        <>
          {result.identical ? (
            <div className="flex items-start gap-2.5 rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
              <FileCheck2 className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
              <div>
                <p className="font-semibold">Kedua PDF identik secara teks ({result.pagesA} halaman).</p>
                <p className="mt-1 text-xs text-success/90">Perbandingan berbasis lapisan teks, bukan tampilan visual.</p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm font-semibold">{result.changedPages} halaman berbeda</p>
              <p className="mt-1 text-xs text-muted">
                PDF pertama {result.pagesA} halaman &middot; PDF kedua {result.pagesB} halaman. Perbandingan berbasis
                lapisan teks, bukan tampilan visual.
              </p>
            </div>
          )}

          <Button
            variant="secondary"
            className="w-full"
            onClick={() =>
              turunloadBytes(
                new TextEncoder().encode(buildCompareReport(a.file?.name ?? "PDF pertama", b.file?.name ?? "PDF kedua", result)),
                "perbandingan.txt",
                "text/plain"
              )
            }
          >
            <Download className="h-4 w-4" aria-hidden /> Unduh laporan (.txt)
          </Button>

          {changed.length > 0 ? (
            <ul className="space-y-3">
              {changed.map((p) => (
                <li key={p.page} className="overflow-hidden rounded-lg border border-border bg-surface">
                  <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
                    <span className="text-sm font-semibold">Halaman {p.page}</span>
                    <span
                      className={
                        "rounded-pill border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider " +
                        STATUS_CLASS[p.status]
                      }
                    >
                      {STATUS_LABEL[p.status]}
                    </span>
                  </div>
                  <div className="space-y-2 p-3">
                    {p.removed.length > 0 ? (
                      <div className="rounded-md border border-danger/30 bg-danger/5 p-2.5">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-danger">Dihapus</p>
                        {p.removed.map((line, i) => (
                          <p key={i} className="break-words font-mono text-xs leading-relaxed text-text">
                            <span className="mr-1.5 select-none text-danger">-</span>
                            {line}
                          </p>
                        ))}
                      </div>
                    ) : null}
                    {p.added.length > 0 ? (
                      <div className="rounded-md border border-success/30 bg-success/5 p-2.5">
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-success">Ditambahkan</p>
                        {p.added.map((line, i) => (
                          <p key={i} className="break-words font-mono text-xs leading-relaxed text-text">
                            <span className="mr-1.5 select-none text-success">+</span>
                            {line}
                          </p>
                        ))}
                      </div>
                    ) : null}
                    {p.removed.length === 0 && p.added.length === 0 ? (
                      <p className="text-xs text-muted">Halaman baru tanpa teks.</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          <Button variant="ghost" className="mt-2 w-full" onClick={resetAll}>
            Mulai sesi baru
          </Button>
        </>
      ) : null}
    </ToolPage>
  );
}
