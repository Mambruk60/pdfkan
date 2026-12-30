import { useEffect, useMemo, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { EmptyState, Field, IconButton, Input } from "../components/ui";
import { useToast } from "../components/Toast";
import {
  clearHistory,
  deleteHistory,
  getHistoryTexts,
  listHistory,
  setHistoryText,
  type HistoryEntry,
} from "../lib/history";
import { extractText } from "../lib/pdf";
import { turunloadBytes } from "../lib/utils";

/** Searchable text of one result: decoded directly for text results, cached extraction for PDFs. */
function textOf(e: HistoryEntry, texts: Record<string, string>): string {
  if (e.mime.startsWith("text/")) {
    try {
      return new TextDecoder().decode(e.bytes);
    } catch {
      return "";
    }
  }
  return texts[e.id] ?? "";
}

export function ActivityPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [round, setRound] = useState(0);
  const attempted = useRef<Set<string>>(new Set());
  const textsRef = useRef<Record<string, string>>({});
  const toast = useToast();

  useEffect(() => {
    attempted.current = new Set();
    listHistory()
      .then(setEntries)
      .catch(() => setEntries([]));
    getHistoryTexts()
      .then((cached) => {
        textsRef.current = cached;
        setTexts(cached);
      })
      .catch(() => {});
  }, [round]);

  const q = query.trim().toLowerCase();

  // PDF results are indexed lazily while a search is active, one by one, and cached in IndexedDB.
  useEffect(() => {
    if (!q) return;
    const todo = entries.filter(
      (e) => e.mime === "application/pdf" && !(e.id in textsRef.current) && !attempted.current.has(e.id)
    );
    if (todo.length === 0) return;
    (async () => {
      for (const e of todo) {
        attempted.current.add(e.id);
        let text = "";
        try {
          text = await extractText(e.bytes.slice(0));
          await setHistoryText(e.id, text).catch(() => {});
        } catch {
          /* unreadable PDF: the entry stays searchable by name and tool */
        }
        textsRef.current = { ...textsRef.current, [e.id]: text };
        setTexts(textsRef.current);
      }
    })();
  }, [q, entries]);

  const filtered = useMemo(() => {
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.fileName.toLowerCase().includes(q) ||
        e.toolName.toLowerCase().includes(q) ||
        textOf(e, texts).toLowerCase().includes(q)
    );
  }, [entries, texts, q]);

  const indexing = q ? entries.filter((e) => e.mime === "application/pdf" && !(e.id in texts)).length : 0;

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

      {entries.length > 0 ? (
        <>
          <Field label="Cari di riwayat" htmlFor="activity-search">
            <Input
              id="activity-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nama berkas, alat, atau isi teks..."
              autoComplete="off"
            />
          </Field>
          {q ? (
            <p className="mb-3 text-xs text-muted" role="status">
              {filtered.length} dari {entries.length} berkas cocok
              {indexing > 0 ? ` · mengindeks teks PDF (${indexing} tersisa)...` : ""}
            </p>
          ) : null}
        </>
      ) : null}

      {entries.length === 0 ? (
        <EmptyState
          title="Belum ada berkas."
          body="Hasil pemrosesan akan muncul di sini dan bisa diunduh ulang kapan saja."
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center">
          <p className="text-sm font-semibold">Tidak ada yang cocok.</p>
          <p className="mt-1 text-sm text-muted">Coba kata lain, atau kosongkan kolom pencarian.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface px-4">
          {filtered.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{e.fileName}</div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
                  <span className="font-bold uppercase tracking-wider text-accent-strong">{e.toolName}</span>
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
