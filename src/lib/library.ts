import { getDb } from "./history";
import { loadPdf } from "./pdf";
import { ensureStorageQuota, isQuotaError, toStorageError } from "./storage";

export type LibraryDoc = {
  id: string;
  name: string;
  mime: string;
  size: number;
  pages: number;
  bytes: ArrayBuffer;
  folderId: string | null;
  tags: string[];
  favorite: boolean;
  source: string;
  version: number;
  createdAt: number;
  updatedAt: number;
  trashedAt: number | null;
};

export type LibraryFolder = { id: string; name: string; createdAt: number };

export type LibraryVersion = {
  id: string;
  docId: string;
  version: number;
  size: number;
  bytes: ArrayBuffer;
  createdAt: number;
};

export type LibraryText = { id: string; text: string };

export async function listLibraryDocs(): Promise<LibraryDoc[]> {
  const all = (await (await getDb()).getAll("libraryDocs")) as LibraryDoc[];
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

async function pageCountOf(mime: string, bytes: ArrayBuffer): Promise<number> {
  if (mime !== "application/pdf") return 0;
  try {
    return (await loadPdf(bytes)).getPageCount();
  } catch {
    return 0;
  }
}

export type AddDocInput = { name: string; mime: string; bytes: Uint8Array; source: string };

/**
 * Saves a document. When an active document with the same name already exists,
 * its current file is kept as an older version and the document moves to version + 1.
 */
export async function addLibraryDoc({ name, mime, bytes, source }: AddDocInput): Promise<{ doc: LibraryDoc; versioned: boolean }> {
  const d = await getDb();
  const copy = bytes.slice().buffer as ArrayBuffer;
  const pages = await pageCountOf(mime, copy.slice(0));
  const now = Date.now();
  const existing = ((await d.getAll("libraryDocs")) as LibraryDoc[]).find(
    (x) => x.trashedAt === null && x.name.toLowerCase() === name.toLowerCase()
  );
  try {
    // Versi baru menyimpan salinan lama + berkas baru: cek kuota untuk keduanya.
    await ensureStorageQuota(copy.byteLength + (existing?.size ?? 0));
  if (existing) {
    await d.put("libraryVersions", {
      id: crypto.randomUUID(),
      docId: existing.id,
      version: existing.version,
      size: existing.size,
      bytes: existing.bytes,
      createdAt: existing.updatedAt,
    } satisfies LibraryVersion);
    const doc: LibraryDoc = {
      ...existing,
      mime,
      size: copy.byteLength,
      pages,
      bytes: copy,
      source,
      version: existing.version + 1,
      updatedAt: now,
    };
    await d.put("libraryDocs", doc);
    await d.delete("libraryText", existing.id);
    return { doc, versioned: true };
  }
    const doc: LibraryDoc = {
      id: crypto.randomUUID(),
      name,
      mime,
      size: copy.byteLength,
      pages,
      bytes: copy,
      folderId: null,
      tags: [],
      favorite: false,
      source,
      version: 1,
      createdAt: now,
      updatedAt: now,
      trashedAt: null,
    };
    await d.put("libraryDocs", doc);
    return { doc, versioned: false };
  } catch (err) {
    throw toStorageError(err);
  }
}

export async function updateLibraryDoc(
  id: string,
  patch: Partial<Pick<LibraryDoc, "folderId" | "tags" | "favorite">>
): Promise<LibraryDoc | null> {
  const d = await getDb();
  const doc = (await d.get("libraryDocs", id)) as LibraryDoc | undefined;
  if (!doc) return null;
  const next = { ...doc, ...patch, updatedAt: Date.now() };
  await d.put("libraryDocs", next);
  return next;
}

export async function trashLibraryDoc(id: string): Promise<void> {
  const d = await getDb();
  const doc = (await d.get("libraryDocs", id)) as LibraryDoc | undefined;
  if (doc) await d.put("libraryDocs", { ...doc, trashedAt: Date.now(), updatedAt: Date.now() });
}

export async function restoreLibraryDoc(id: string): Promise<void> {
  const d = await getDb();
  const doc = (await d.get("libraryDocs", id)) as LibraryDoc | undefined;
  if (doc) await d.put("libraryDocs", { ...doc, trashedAt: null, updatedAt: Date.now() });
}

export async function deleteLibraryDoc(id: string): Promise<void> {
  const d = await getDb();
  const versions = (await d.getAllFromIndex("libraryVersions", "docId", id)) as LibraryVersion[];
  await Promise.all([
    d.delete("libraryDocs", id),
    d.delete("libraryText", id),
    ...versions.map((v) => d.delete("libraryVersions", v.id)),
  ]);
}

export async function emptyLibraryTrash(): Promise<void> {
  const docs = await listLibraryDocs();
  await Promise.all(docs.filter((x) => x.trashedAt !== null).map((x) => deleteLibraryDoc(x.id)));
}

export async function clearLibrary(): Promise<void> {
  const d = await getDb();
  await Promise.all([
    d.clear("libraryDocs"),
    d.clear("libraryFolders"),
    d.clear("libraryText"),
    d.clear("libraryVersions"),
  ]);
}

export async function listLibraryFolders(): Promise<LibraryFolder[]> {
  const all = (await (await getDb()).getAll("libraryFolders")) as LibraryFolder[];
  return all.sort((a, b) => a.name.localeCompare(b.name));
}

export async function createLibraryFolder(name: string): Promise<LibraryFolder> {
  const d = await getDb();
  const clean = name.trim();
  const all = (await d.getAll("libraryFolders")) as LibraryFolder[];
  const hit = all.find((f) => f.name.toLowerCase() === clean.toLowerCase());
  if (hit) return hit;
  const folder: LibraryFolder = { id: crypto.randomUUID(), name: clean, createdAt: Date.now() };
  await d.put("libraryFolders", folder);
  return folder;
}

export async function deleteLibraryFolder(id: string): Promise<void> {
  const d = await getDb();
  const docs = (await d.getAll("libraryDocs")) as LibraryDoc[];
  await Promise.all([
    d.delete("libraryFolders", id),
    ...docs.filter((x) => x.folderId === id).map((x) => d.put("libraryDocs", { ...x, folderId: null })),
  ]);
}

export async function listLibraryVersions(docId: string): Promise<LibraryVersion[]> {
  const all = (await (await getDb()).getAllFromIndex("libraryVersions", "docId", docId)) as LibraryVersion[];
  return all.sort((a, b) => a.version - b.version);
}

export async function getLibraryTexts(): Promise<Record<string, string>> {
  const all = (await (await getDb()).getAll("libraryText")) as LibraryText[];
  return Object.fromEntries(all.map((x) => [x.id, x.text]));
}

export async function setLibraryText(id: string, text: string): Promise<void> {
  try {
    await (await getDb()).put("libraryText", { id, text });
  } catch (err) {
    /* indeks teks bersifat best-effort: kuota habis bukan kegagalan simpan dokumen */
    if (!isQuotaError(err)) throw err;
  }
}
