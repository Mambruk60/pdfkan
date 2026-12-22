import { useCallback, useEffect, useState } from "react";
import { Trash2, X } from "lucide-react";
import { IconButton } from "./ui";
import { useToast } from "./Toast";
import { clearHistory, deleteHistory, listHistory, type HistoryEntry } from "../lib/history";
import { downloadBytes } from "../lib/utils";

export function ActivityPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const toast = useToast();

  const refresh = useCallback(() => {
    listHistory()
      .then(setEntries)
      .catch(() => setEntries([]));
  }, []);

  useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />
      <aside
        role="complementary"
        aria-label="Activity"
        className="absolute right-0 top-0 h-full w-[min(320px,90vw)] overflow-y-auto border-l border-border bg-bg p-4 shadow-pop"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-mono text-[11px] uppercase tracking-[.12em]">Activity</h2>
          <IconButton label="Close activity" onClick={onClose}>
            <X className="h-5 w-5" />
          </IconButton>
        </div>
        {entries.length === 0 ? (
          <p className="text-xs uppercase tracking-wider text-muted">No recent files</p>
        ) : (
          <ul className="divide-y divide-border">
            {entries.map((e) => (
              <li key={e.id} className="flex items-center gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{e.fileName}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
                    <span className="font-bold uppercase tracking-wider text-accent-strong">{e.toolName}</span>
                    <time dateTime={new Date(e.createdAt).toISOString()}>
                      {new Date(e.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </time>
                  </div>
                </div>
                <button
                  className="text-xs text-muted hover:text-text"
                  onClick={() => downloadBytes(new Uint8Array(e.bytes), e.fileName, e.mime)}
                >
                  Redownload
                </button>
                <IconButton
                  label={`Delete ${e.fileName} from history`}
                  onClick={async () => {
                    await deleteHistory(e.id);
                    refresh();
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
        {entries.length > 0 ? (
          <button
            className="mt-4 text-xs text-danger"
            onClick={async () => {
              await clearHistory();
              refresh();
              toast("info", "History cleared");
            }}
          >
            Clear history
          </button>
        ) : null}
      </aside>
    </div>
  );
}
