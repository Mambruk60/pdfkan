import { openDB, type IDBPDatabase } from "idb";

export type HistoryEntry = {
  id: string;
  toolId: string;
  toolName: string;
  fileName: string;
  mime: string;
  bytes: ArrayBuffer;
  createdAt: number;
};

let dbPromise: Promise<IDBPDatabase> | null = null;

function db(): Promise<IDBPDatabase> {
  return (dbPromise ??= openDB("pdfkan", 1, {
    upgrade(d) {
      d.createObjectStore("history", { keyPath: "id" }).createIndex("createdAt", "createdAt");
      d.createObjectStore("signatures", { keyPath: "id" });
    },
  }));
}

export async function addHistory(
  entry: Omit<HistoryEntry, "id" | "createdAt">,
  limit: number
): Promise<HistoryEntry> {
  const d = await db();
  const full: HistoryEntry = { ...entry, id: crypto.randomUUID(), createdAt: Date.now() };
  await d.put("history", full);
  if (limit > 0) {
    const all = await d.getAllFromIndex("history", "createdAt");
    const extra = all.slice(0, Math.max(0, all.length - limit));
    await Promise.all(extra.map((x) => d.delete("history", x.id)));
  }
  return full;
}

export async function listHistory(): Promise<HistoryEntry[]> {
  const d = await db();
  const all = await d.getAllFromIndex("history", "createdAt");
  return all.reverse();
}

export async function deleteHistory(id: string): Promise<void> {
  await (await db()).delete("history", id);
}

export async function clearHistory(): Promise<void> {
  await (await db()).clear("history");
}

/** Removes entries older than 24h when auto-wipe is on. */
export async function wipeOldHistory(maxAgeMs = 24 * 60 * 60 * 1000): Promise<void> {
  const d = await db();
  const cutoff = Date.now() - maxAgeMs;
  const all = await d.getAllFromIndex("history", "createdAt");
  await Promise.all(all.filter((x) => x.createdAt < cutoff).map((x) => d.delete("history", x.id)));
}

export { db as getDb };

