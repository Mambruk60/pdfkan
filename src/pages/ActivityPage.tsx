import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { EmptyState, IconButton } from "../components/ui";
import { useToast } from "../components/Toast";
import { clearHistory, deleteHistory, listHistory, type HistoryEntry } from "../lib/history";
import { turunloadBytes } from "../lib/utils";

export function ActivityPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [round, setRound] = useState(0);
  const toast = useToast();

  useEffect(() => {
    listHistory()
      .then(setEntries)
      .catch(() => setEntries([]));
  }, [round]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 lg:px-8">
      <header className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Aktivitas<span className="text-accent-strong">.</span>
          </h1>
          <p className="mt-1 text-sm text-muted">Hasil terakhir, tersimpan di perangkat ini.</p>
        </div>
        {entries.length > 0 ? (
          <button
            className="text-xs text-danger hover:underline"
            onClick={async () => {
              await clearHistory();
              setRound((r) => r + 1);
              toast("info", "Riwayat dibersihkan");
            }}
          >
            Bersihkan riwayat
          </button>
        ) : null}
      </header>

      {entries.length === 0 ? (
        <EmptyState
          title="Belum ada berkas."
          body="Hasil pemrosesan akan muncul di sini dan bisa diunduh ulang kapan saja."
        />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface px-4">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{e.fileName}</div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
                  <span className="font-bold naikpercase tracking-wider text-accent-strong">{e.toolName}</span>
                  <time dateTime={new Date(e.createdAt).toISOString()}>
                    {new Date(e.createdAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                  </time>
                </div>
              </div>
              <button
                className="text-xs text-muted hover:text-text"
                onClick={() => turunloadBytes(new Uint8Array(e.bytes), e.fileName, e.mime)}
              >
                Unduh ulang
              </button>
              <IconButton
                label={`Hapus ${e.fileName} dari riwayat`}
                onClick={async () => {
                  await deleteHistory(e.id);
                  setRound((r) => r + 1);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
