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

export type HistoryText = { id: string; text: string };

let dbPromise: Promise<IDBPDatabase> | null = null;

function db(): Promise<IDBPDatabase> {
  return (dbPromise ??= openDB("pdfkan", 3, {
    upgrade(d, oldVersion) {
      if (oldVersion < 1) {
        d.createObjectStore("history", { keyPath: "id" }).createIndex("createdAt", "createdAt");
        d.createObjectStore("signatures", { keyPath: "id" });
      }
      if (oldVersion < 2) {
        // extracted text per history entry, for full-text search over saved results
        d.createObjectStore("historyText", { keyPath: "id" });
      }
      if (oldVersion < 3) {
        // document library: saved documents, folders, text index and older versions
        d.createObjectStore("libraryDocs", { keyPath: "id" });
        d.createObjectStore("libraryFolders", { keyPath: "id" });
        d.createObjectStore("libraryText", { keyPath: "id" });
        d.createObjectStore("libraryVersions", { keyPath: "id" }).createIndex("docId", "docId");
      }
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
    await Promise.all(extra.flatMap((x) => [d.delete("history", x.id), d.delete("historyText", x.id)]));
  }
  return full;
}

export async function listHistory(): Promise<HistoryEntry[]> {
  const d = await db();
  const all = await d.getAllFromIndex("history", "createdAt");
  return all.reverse();
}

export async function deleteHistory(id: string): Promise<void> {
  const d = await db();
  await d.delete("history", id);
  await d.delete("historyText", id);
}

export async function clearHistory(): Promise<void> {
  const d = await db();
  await d.clear("history");
  await d.clear("historyText");
}

/** Removes entries older than 24h when auto-wipe is on. */
export async function wipeOldHistory(maxAgeMs = 24 * 60 * 60 * 1000): Promise<void> {
  const d = await db();
  const cutoff = Date.now() - maxAgeMs;
  const all = await d.getAllFromIndex("history", "createdAt");
  await Promise.all(
    all.filter((x) => x.createdAt < cutoff).flatMap((x) => [d.delete("history", x.id), d.delete("historyText", x.id)])
  );
}

/** Extracted search text for every cached history entry, keyed by entry id. */
export async function getHistoryTexts(): Promise<Record<string, string>> {
  const all = (await (await db()).getAll("historyText")) as HistoryText[];
  return Object.fromEntries(all.map((x) => [x.id, x.text]));
}

export async function setHistoryText(id: string, text: string): Promise<void> {
  await (await db()).put("historyText", { id, text });
}

export { db as getDb };

