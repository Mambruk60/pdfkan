import { useEffect, useMemo, useRef, useState } from "react";
import { Download, FolderPlus, Library, Star, Trash2 } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, EmptyState, Field, IconButton, Input, Pill } from "../components/ui";
import { useToast } from "../components/Toast";
import {
  addLibraryDoc,
  createLibraryFolder,
  deleteLibraryDoc,
  deleteLibraryFolder,
  emptyLibraryTrash,
  getLibraryTexts,
  listLibraryDocs,
  listLibraryFolders,
  listLibraryVersions,
  restoreLibraryDoc,
  setLibraryText,
  trashLibraryDoc,
  updateLibraryDoc,
  type LibraryDoc,
  type LibraryFolder,
  type LibraryVersion,
} from "../lib/library";
import { extractText } from "../lib/pdf";
import { StorageQuotaError } from "../lib/storage";
import { baseName, cx, formatBytes, turunloadBytes } from "../lib/utils";

const ALL = "all";

function searchableText(d: LibraryDoc, texts: Record<string, string>): string {
  if (d.mime.startsWith("text/")) {
    try {
      return new TextDecoder().decode(d.bytes);
    } catch {
      return "";
    }
  }
  return texts[d.id] ?? "";
}

function versionedName(name: string, version: number): string {
  const m = name.match(/\.[a-z0-9]+$/i);
  const ext = m ? m[0] : "";
  return `${baseName(name)}-v${version}${ext}`;
}

export function LibraryPage() {
  const [docs, setDocs] = useState<LibraryDoc[]>([]);
  const [folders, setFolders] = useState<LibraryFolder[]>([]);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>(ALL);
  const [round, setRound] = useState(0);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [tagEditId, setTagEditId] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState("");
  const [versionsOpenId, setVersionsOpenId] = useState<string | null>(null);
  const [versions, setVersions] = useState<Record<string, LibraryVersion[]>>({});
  const attempted = useRef<Set<string>>(new Set());
  const textsRef = useRef<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => {
    attempted.current = new Set();
    listLibraryDocs()
      .then(setDocs)
      .catch(() => setDocs([]));
    listLibraryFolders()
      .then(setFolders)
      .catch(() => setFolders([]));
    getLibraryTexts()
      .then((cached) => {
        textsRef.current = cached;
        setTexts(cached);
      })
      .catch(() => {});
  }, [round]);

  const addFiles = async (files: File[]) => {
    const skipped: string[] = [];
    let quotaMessage: string | null = null;
    let added = 0;
    let versioned = 0;
    for (const f of files) {
      if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
        skipped.push(f.name);
        continue;
      }
      try {
        const res = await addLibraryDoc({
          name: f.name,
          mime: "application/pdf",
          bytes: new Uint8Array(await f.arrayBuffer()),
          source: "Unggahan",
        });
        added++;
        if (res.versioned) versioned++;
      } catch (err) {
        if (err instanceof StorageQuotaError) {
          quotaMessage = err.message;
        } else {
          skipped.push(f.name);
        }
      }
    }
    if (added > 0) {
      setRound((r) => r + 1);
      toast(
        "success",
        versioned > 0 ? `${added} dokumen disimpan (${versioned} versi baru)` : `${added} dokumen disimpan ke Pustaka`
      );
    }
    if (quotaMessage) toast("error", quotaMessage);
    if (skipped.length > 0) toast("error", `Bukan PDF yang bisa dibaca: ${skipped.join(", ")}`);
  };

  const q = query.trim().toLowerCase();

  // PDF text is indexed lazily while a search is active, one file at a time, and cached.
  useEffect(() => {
    if (!q) return;
    const todo = docs.filter(
      (d) =>
        d.trashedAt === null &&
        d.mime === "application/pdf" &&
        !(d.id in textsRef.current) &&
        !attempted.current.has(d.id)
    );
    if (todo.length === 0) return;
    (async () => {
      for (const doc of todo) {
        attempted.current.add(doc.id);
        let text = "";
        try {
          text = await extractText(doc.bytes.slice(0));
          await setLibraryText(doc.id, text).catch(() => {});
        } catch {
          /* unreadable PDF: stays searchable by name, tag and source */
        }
        textsRef.current = { ...textsRef.current, [doc.id]: text };
        setTexts(textsRef.current);
      }
    })();
  }, [q, docs]);

  const folderName = (id: string | null) => (id ? folders.find((f) => f.id === id)?.name ?? "" : "");
  const activeDocs = docs.filter((d) => d.trashedAt === null);
  const trashDocs = docs.filter((d) => d.trashedAt !== null);

  const base = useMemo(() => {
    if (filter === "trash") return trashDocs;
    if (filter === "fav") return activeDocs.filter((d) => d.favorite);
    if (filter.startsWith("folder:")) {
      const id = filter.slice("folder:".length);
      return activeDocs.filter((d) => d.folderId === id);
    }
    return activeDocs;
  }, [docs, filter]);

  const filtered = useMemo(() => {
    if (!q) return base;
    return base.filter((d) => {
      const meta = `${d.name} ${d.source} ${d.tags.join(" ")} ${folderName(d.folderId)}`.toLowerCase();
      return meta.includes(q) || searchableText(d, texts).toLowerCase().includes(q);
    });
  }, [base, texts, q, folders]);

  const indexing =
    q && filter !== "trash"
      ? activeDocs.filter((d) => d.mime === "application/pdf" && !(d.id in texts)).length
      : 0;

  const refresh = () => setRound((r) => r + 1);

  const patch = async (id: string, p: Partial<Pick<LibraryDoc, "folderId" | "tags" | "favorite">>) => {
    await updateLibraryDoc(id, p);
    refresh();
  };

  const saveTags = async (d: LibraryDoc) => {
    const tags = Array.from(
      new Set(
        tagDraft
          .split(",")
          .map((t) => t.trim().replace(/^#/, ""))
          .filter(Boolean)
      )
    );
    await patch(d.id, { tags });
    setTagEditId(null);
  };

  const toggleVersions = async (d: LibraryDoc) => {
    if (versionsOpenId === d.id) {
      setVersionsOpenId(null);
      return;
    }
    setVersionsOpenId(d.id);
    if (!versions[d.id]) {
      const list = await listLibraryVersions(d.id).catch(() => []);
      setVersions((v) => ({ ...v, [d.id]: list }));
    }
  };

  const createFolder = async () => {
    const name = newFolderName.trim();
    if (!name) return;
    await createLibraryFolder(name);
    setNewFolderOpen(false);
    setNewFolderName("");
    refresh();
  };

  const removeFolder = async (id: string) => {
    await deleteLibraryFolder(id);
    setFilter(ALL);
    refresh();
    toast("info", "Folder dihapus, dokumennya kembali ke Semua");
  };

  const totalSize = activeDocs.reduce((n, d) => n + d.size, 0);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 lg:px-8">
      <header className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Pustaka<span className="text-accent-strong">.</span>
          </h1>
          <p className="mt-1 text-sm text-muted">Dokumen tersimpan di perangkat ini, siap dibuka lagi kapan saja.</p>
        </div>
        {docs.length > 0 ? (
          <p className="text-right text-[11px] font-semibold uppercase tracking-wider text-muted">
            {activeDocs.length} dokumen
            <br />
            {formatBytes(totalSize)}
          </p>
        ) : null}
      </header>

      {docs.length === 0 ? (
        <>
          <EmptyState
            title="Pustaka masih kosong."
            body="Tambahkan PDF atau simpan hasil alat ke sini. Folder, tag, favorit, dan pencarian teks siap membantu."
          />
          <Dropzone
            accept="application/pdf"
            multiple
            icon={<Library className="h-6 w-6" />}
            title="Pilih PDF untuk Pustaka"
            hint="Ketuk untuk memilih atau lepas di sini"
            onFiles={addFiles}
          />
        </>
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
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[200px] flex-1">
              <Field label="Cari di Pustaka" htmlFor="library-search">
                <Input
                  id="library-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Nama, tag, folder, atau isi teks..."
                  autoComplete="off"
                />
              </Field>
            </div>
            <Button variant="secondary" className="mb-4" onClick={() => fileRef.current?.click()}>
              <FolderPlus className="h-4 w-4" aria-hidden /> Tambah PDF
            </Button>
          </div>

          <div className="mb-2 flex flex-wrap items-center gap-2" role="group" aria-label="Filter Pustaka">
            <Pill active={filter === ALL} onClick={() => setFilter(ALL)}>
              Semua ({activeDocs.length})
            </Pill>
            <Pill active={filter === "fav"} onClick={() => setFilter("fav")}>
              Favorit ({activeDocs.filter((d) => d.favorite).length})
            </Pill>
            {folders.map((f) => (
              <Pill key={f.id} active={filter === `folder:${f.id}`} onClick={() => setFilter(`folder:${f.id}`)}>
                {f.name} ({activeDocs.filter((d) => d.folderId === f.id).length})
              </Pill>
            ))}
            {trashDocs.length > 0 ? (
              <Pill active={filter === "trash"} onClick={() => setFilter("trash")}>
                Sampah ({trashDocs.length})
              </Pill>
            ) : null}
            {!newFolderOpen ? (
              <button
                type="button"
                onClick={() => setNewFolderOpen(true)}
                className="text-xs font-semibold text-accent-strong hover:underline"
              >
                + Folder baru
              </button>
            ) : null}
          </div>

          {newFolderOpen ? (
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[200px] flex-1">
                <Field label="Nama folder baru" htmlFor="library-new-folder">
                  <Input
                    id="library-new-folder"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Kerja, Kuliah, Arsip..."
                    autoComplete="off"
                  />
                </Field>
              </div>
              <Button className="mb-4" onClick={createFolder} disabled={!newFolderName.trim()}>
                Buat folder
              </Button>
              <Button
                variant="ghost"
                className="mb-4"
                onClick={() => {
                  setNewFolderOpen(false);
                  setNewFolderName("");
                }}
              >
                Batal
              </Button>
            </div>
          ) : null}

          {filter.startsWith("folder:") ? (
            <div className="mb-3 flex items-center justify-between text-xs text-muted">
              <span>
                Folder <strong className="text-text">{folderName(filter.slice("folder:".length))}</strong>
              </span>
              <button
                type="button"
                className="text-danger hover:underline"
                onClick={() => removeFolder(filter.slice("folder:".length))}
              >
                Hapus folder ini
              </button>
            </div>
          ) : null}

          {filter === "trash" && trashDocs.length > 0 ? (
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                className="text-xs text-danger hover:underline"
                onClick={async () => {
                  await emptyLibraryTrash();
                  refresh();
                  toast("info", "Sampah dikosongkan");
                }}
              >
                Kosongkan sampah
              </button>
            </div>
          ) : null}

          {q ? (
            <p className="mb-3 text-xs text-muted" role="status">
              {filtered.length} dari {base.length} dokumen cocok
              {indexing > 0 ? ` · mengindeks teks PDF (${indexing} tersisa)...` : ""}
            </p>
          ) : null}

          {filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center">
              {q ? (
                <>
                  <p className="text-sm font-semibold">Tidak ada yang cocok.</p>
                  <p className="mt-1 text-sm text-muted">Coba kata lain, atau kosongkan kolom pencarian.</p>
                </>
              ) : filter === "trash" ? (
                <p className="text-sm text-muted">Sampah kosong.</p>
              ) : filter === "fav" ? (
                <p className="text-sm text-muted">Belum ada dokumen favorit.</p>
              ) : filter.startsWith("folder:") ? (
                <p className="text-sm text-muted">Folder ini masih kosong.</p>
              ) : (
                <p className="text-sm text-muted">Belum ada dokumen.</p>
              )}
            </div>
          ) : filter === "trash" ? (
            <ul className="space-y-2">
              {filtered.map((d) => (
                <li key={d.id} className="rounded-lg border border-border bg-surface p-3.5">
                  <div className="truncate text-sm font-semibold">{d.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {formatBytes(d.size)} · dibuang{" "}
                    {new Date(d.trashedAt ?? d.updatedAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      aria-label={`Pulihkan ${d.name}`}
                      onClick={async () => {
                        await restoreLibraryDoc(d.id);
                        refresh();
                      }}
                    >
                      Pulihkan
                    </Button>
                    <Button
                      variant="danger"
                      aria-label={`Hapus permanen ${d.name}`}
                      onClick={async () => {
                        await deleteLibraryDoc(d.id);
                        refresh();
                      }}
                    >
                      Hapus permanen
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="space-y-2">
              {filtered.map((d) => (
                <li key={d.id} className="rounded-lg border border-border bg-surface p-3.5">
                  <div className="flex items-start gap-1.5">
                    <IconButton
                      label={d.favorite ? `Hapus favorit ${d.name}` : `Favoritkan ${d.name}`}
                      active={d.favorite}
                      aria-pressed={d.favorite}
                      onClick={() => patch(d.id, { favorite: !d.favorite })}
                    >
                      <Star className={cx("h-4 w-4", d.favorite && "fill-current text-accent-strong")} aria-hidden />
                    </IconButton>
                    <div className="min-w-0 flex-1 pt-1.5">
                      <div className="truncate text-sm font-semibold">{d.name}</div>
                      <div className="mt-0.5 text-[11px] text-muted">
                        {formatBytes(d.size)}
                        {d.pages ? ` · ${d.pages} halaman` : ""} · v{d.version} · {d.source} ·{" "}
                        <time dateTime={new Date(d.updatedAt).toISOString()}>
                          {new Date(d.updatedAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                        </time>
                      </div>
                      {d.folderId || d.tags.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                          {d.folderId ? (
                            <span className="rounded-pill border border-border bg-bg px-2 py-0.5 text-muted">
                              {folderName(d.folderId)}
                            </span>
                          ) : null}
                          {d.tags.map((t) => (
                            <span key={t} className="rounded-pill bg-accent-subtle px-2 py-0.5 text-accent-strong">
                              #{t}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <IconButton
                      label={`Unduh ${d.name}`}
                      onClick={() => turunloadBytes(new Uint8Array(d.bytes), d.name, d.mime)}
                    >
                      <Download className="h-4 w-4" aria-hidden />
                    </IconButton>
                    <IconButton
                      label={`Buang ${d.name} ke sampah`}
                      onClick={async () => {
                        await trashLibraryDoc(d.id);
                        refresh();
                        toast("info", `${d.name} dipindahkan ke Sampah`);
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </IconButton>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <select
                      aria-label={`Folder untuk ${d.name}`}
                      value={d.folderId ?? ""}
                      onChange={(e) => patch(d.id, { folderId: e.target.value || null })}
                      className="h-8 rounded-md border border-border bg-bg px-2 text-xs text-text focus:outline-2 focus:outline-focus"
                    >
                      <option value="">Tanpa folder</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label={`${d.tags.length > 0 ? "Ubah tag" : "Tambah tag"} ${d.name}`}
                      className="text-xs font-semibold text-accent-strong hover:underline"
                      onClick={() => {
                        if (tagEditId === d.id) {
                          setTagEditId(null);
                        } else {
                          setTagEditId(d.id);
                          setTagDraft(d.tags.join(", "));
                        }
                      }}
                    >
                      {d.tags.length > 0 ? "Ubah tag" : "Tambah tag"}
                    </button>
                    {d.version > 1 ? (
                      <button
                        type="button"
                        aria-label={`Riwayat versi ${d.name}`}
                        className="text-xs text-muted hover:text-text hover:underline"
                        onClick={() => toggleVersions(d)}
                      >
                        {d.version - 1} versi lama
                      </button>
                    ) : null}
                  </div>

                  {tagEditId === d.id ? (
                    <div className="mt-2 flex flex-wrap items-end gap-2">
                      <div className="min-w-[200px] flex-1">
                        <Field
                          label={`Tag untuk ${d.name}`}
                          htmlFor={`library-tag-${d.id}`}
                          hint="Pisahkan dengan koma, mis. laporan, 2026"
                        >
                          <Input
                            id={`library-tag-${d.id}`}
                            value={tagDraft}
                            onChange={(e) => setTagDraft(e.target.value)}
                            placeholder="laporan, penting"
                            autoComplete="off"
                          />
                        </Field>
                      </div>
                      <Button variant="secondary" className="mb-4" onClick={() => saveTags(d)}>
                        Simpan tag
                      </Button>
                    </div>
                  ) : null}

                  {versionsOpenId === d.id ? (
                    <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-bg px-3 text-xs">
                      {(versions[d.id] ?? []).map((v) => (
                        <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span className="text-muted">
                            Versi {v.version} · {formatBytes(v.size)} ·{" "}
                            {new Date(v.createdAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                          </span>
                          <button
                            type="button"
                            className="font-semibold text-accent-strong hover:underline"
                            onClick={() => turunloadBytes(new Uint8Array(v.bytes), versionedName(d.name, v.version), d.mime)}
                          >
                            Unduh versi {v.version}
                          </button>
                        </li>
                      ))}
                      {versions[d.id] && versions[d.id].length === 0 ? (
                        <li className="py-2 text-muted">Belum ada versi lama untuk berkas ini.</li>
                      ) : null}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
