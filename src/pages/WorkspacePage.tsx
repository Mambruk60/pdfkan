import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, FilePen, Search, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, IconButton, Input, Pill, Skeleton } from "../components/ui";
import { useToast } from "../components/Toast";
import { ResultCard, ToolPage } from "../tools/shared";
import { useProcessor } from "../tools/useProcessor";
import { loadPdf, renderPage, renderPages } from "../lib/pdf";
import { applyPlacements, editedName, findText, type Placement, type TextSearchResult } from "../lib/workspace";
import { listLibraryDocs, type LibraryDoc } from "../lib/library";
import { onIncomingFile, takePendingFile, type IncomingFile } from "../lib/openFile";
import { baseName, cx, formatBytes } from "../lib/utils";

type Tool = "select" | "text" | "image" | "highlight" | "box";
type DragState = { id: string; startX: number; startY: number; origX: number; origY: number };
type DocFile = { name: string; bytes: ArrayBuffer };

const clampPct = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v));
const TOOL_LABEL: Record<string, string> = { text: "Teks", image: "Gambar", highlight: "Sorotan", box: "Kotak" };

export function WorkspacePage() {
  const [file, setFile] = useState<DocFile | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [sizes, setSizes] = useState<Array<{ width: number; height: number }>>([]);
  const [pageNumber, setPageNumber] = useState(1);
  const [preview, setPreview] = useState<string | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [zoom, setZoom] = useState(100);
  const [previewW, setPreviewW] = useState(0);
  const [tool, setTool] = useState<Tool>("select");
  const [pendingImage, setPendingImage] = useState<{ dataUrl: string; mime: string } | null>(null);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [searchQ, setSearchQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<TextSearchResult | null>(null);
  const [name, setName] = useState("diedit");
  const [startDocs, setStartDocs] = useState<LibraryDoc[]>([]);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const toast = useToast();
  const { busy, result, run, reset } = useProcessor({ id: "workspace", name: "Ruang Kerja" });

  useEffect(() => {
    listLibraryDocs()
      .then((docs) => setStartDocs(docs.filter((d) => d.trashedAt === null && d.mime === "application/pdf")))
      .catch(() => {});
  }, [result]);

  // Files opened from outside the app (Android intent, PWA file handler) land here.
  useEffect(() => {
    const open = (f: IncomingFile) => {
      reset();
      setFile({ name: f.name, bytes: f.bytes });
    };
    const pending = takePendingFile();
    if (pending) open(pending);
    return onIncomingFile(open);
  }, []);

  const openFile = async (files: File[]) => {
    const f = files[0];
    if (f) setFile({ name: f.name, bytes: await f.arrayBuffer() });
  };

  useEffect(() => {
    if (!file) {
      setPageCount(0);
      setSizes([]);
      setPageNumber(1);
      setPreview(null);
      setThumbs([]);
      setPlacements([]);
      setSelectedId(null);
      setSearchResult(null);
      setSearchQ("");
      setQuery("");
      setTool("select");
      setPendingImage(null);
      return;
    }
    let alive = true;
    setName(editedName(file.name));
    setPageNumber(1);
    setPlacements([]);
    setSelectedId(null);
    setSearchResult(null);
    setSearchQ("");
    setQuery("");
    setTool("select");
    setPendingImage(null);
    (async () => {
      try {
        const doc = await loadPdf(file.bytes);
        const pages = doc.getPages();
        if (!alive) return;
        setPageCount(pages.length);
        setSizes(pages.map((p) => p.getSize()));
        const first = Array.from({ length: Math.min(pages.length, 60) }, (_, i) => i + 1);
        renderPages(file.bytes, first, 0.28)
          .then((canvases) => alive && setThumbs(canvases.map((c) => c.toDataURL("image/png"))))
          .catch(() => {});
      } catch {
        if (alive) toast("error", "PDF ini tidak bisa dibaca");
      }
    })();
    return () => {
      alive = false;
    };
  }, [file]);

  useEffect(() => {
    if (!file || pageCount === 0) return;
    let alive = true;
    setLoadingPage(true);
    renderPage(file.bytes, pageNumber, 1.5)
      .then((c) => alive && setPreview(c.toDataURL("image/png")))
      .catch(() => alive && setPreview(null))
      .finally(() => alive && setLoadingPage(false));
    return () => {
      alive = false;
    };
  }, [file, pageNumber, pageCount]);

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const measure = () => setPreviewW(el.getBoundingClientRect().width);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [preview]);

  const updatePlacement = (id: string, patch: Partial<Placement>) =>
    setPlacements((all) => all.map((p) => (p.id === id ? ({ ...p, ...patch } as Placement) : p)));

  const removePlacement = (id: string) => {
    setPlacements((all) => all.filter((p) => p.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
  };

  const pickImage = (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(png|jpeg)$/.test(f.type)) {
      toast("error", "Gunakan gambar PNG atau JPG");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPendingImage({ dataUrl: String(reader.result), mime: f.type });
      setTool("image");
    };
    reader.readAsDataURL(f);
  };

  const place = (e: React.MouseEvent<HTMLDivElement>) => {
    if (tool === "select") {
      setSelectedId(null);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = clampPct(((e.clientX - r.left) / r.width) * 100);
    const y = clampPct(((e.clientY - r.top) / r.height) * 100);
    const id = crypto.randomUUID();
    if (tool === "text") {
      setPlacements((all) => [...all, { id, kind: "text", page: pageNumber, xPct: x, yPct: y, text: "Teks baru", size: 18, color: "#111111" }]);
    } else if (tool === "highlight") {
      setPlacements((all) => [
        ...all,
        { id, kind: "highlight", page: pageNumber, xPct: clampPct(x - 10, 0, 80), yPct: clampPct(y - 2, 0, 96), wPct: 20, hPct: 4, color: "#ffd54a" },
      ]);
    } else if (tool === "box") {
      setPlacements((all) => [
        ...all,
        { id, kind: "box", page: pageNumber, xPct: clampPct(x - 10, 0, 75), yPct: clampPct(y - 5, 0, 90), wPct: 20, hPct: 10, color: "#d9483b" },
      ]);
    } else if (tool === "image" && pendingImage) {
      setPlacements((all) => [
        ...all,
        {
          id,
          kind: "image",
          page: pageNumber,
          xPct: clampPct(x - 10, 0, 76),
          yPct: clampPct(y, 0, 96),
          wPct: 20,
          dataUrl: pendingImage.dataUrl,
          mime: pendingImage.mime,
        },
      ]);
      setPendingImage(null);
      setTool("select");
    }
    setSelectedId(id);
  };

  const onPlacementDown = (e: React.PointerEvent<HTMLButtonElement>, p: Placement) => {
    e.stopPropagation();
    setSelectedId(p.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: p.id, startX: e.clientX, startY: e.clientY, origX: p.xPct, origY: p.yPct };
  };

  const onPlacementMove = (e: React.PointerEvent<HTMLButtonElement>, p: Placement) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== p.id) return;
    const rect = previewRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = ((e.clientX - drag.startX) / rect.width) * 100;
    const dy = ((e.clientY - drag.startY) / rect.height) * 100;
    updatePlacement(p.id, { xPct: clampPct(drag.origX + dx, 0, 98), yPct: clampPct(drag.origY + dy, 0, 98) });
  };

  const onPlacementUp = (p: Placement) => {
    if (dragRef.current?.id === p.id) dragRef.current = null;
  };

  const onPlacementKey = (e: React.KeyboardEvent<HTMLButtonElement>, p: Placement) => {
    const step = e.shiftKey ? 5 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[e.key];
    if (move) {
      e.preventDefault();
      e.stopPropagation();
      setSelectedId(p.id);
      updatePlacement(p.id, { xPct: clampPct(p.xPct + move[0], 0, 98), yPct: clampPct(p.yPct + move[1], 0, 98) });
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      e.stopPropagation();
      removePlacement(p.id);
    }
  };

  const runSearch = async () => {
    if (!file) return;
    const q = query.trim();
    if (!q) {
      setSearchResult(null);
      setSearchQ("");
      return;
    }
    setSearching(true);
    try {
      const res = await findText(file.bytes, q);
      setSearchResult(res);
      setSearchQ(q.toLowerCase());
      if (res.matches.length > 0) setPageNumber(res.matches[0].page);
    } catch {
      toast("error", "Teks PDF ini tidak bisa dicari");
    } finally {
      setSearching(false);
    }
  };

  const save = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      if (placements.length === 0) throw new Error("Tambahkan minimal satu elemen dulu");
      const bytes = await applyPlacements(file.bytes, placements);
      return { name: `${baseName(name.trim() || "diedit")}.pdf`, mime: "application/pdf", bytes };
    });

  const sel = placements.find((p) => p.id === selectedId) ?? null;
  const activeSearch = searchQ !== "" && searchQ === query.trim().toLowerCase() && searchResult !== null;
  const highlights = activeSearch ? searchResult!.rectsByPage[pageNumber] ?? [] : [];
  const matches = activeSearch ? searchResult!.matches : [];
  const totalHits = matches.reduce((n, m) => n + m.count, 0);

  const placementStyle = (p: Placement): CSSProperties => {
    const base = { left: `${p.xPct}%`, top: `${p.yPct}%` };
    if (p.kind === "text") {
      const pageW = sizes[p.page - 1]?.width ?? 595.28;
      return {
        ...base,
        fontSize: `${Math.max(1, (p.size * (previewW || 600)) / pageW)}px`,
        color: p.color,
        lineHeight: 1.25,
        whiteSpace: "pre",
      };
    }
    if (p.kind === "image") return { ...base, width: `${p.wPct}%` };
    if (p.kind === "highlight") return { ...base, width: `${p.wPct}%`, height: `${p.hPct}%`, backgroundColor: `${p.color}59` };
    return { ...base, width: `${p.wPct}%`, height: `${p.hPct}%`, border: `2px solid ${p.color}` };
  };

  const body = result ? (
    <ResultCard
      result={result}
      onReset={() => {
        reset();
        setFile(null);
      }}
    />
  ) : !file ? (
    <>
      <Dropzone
        accept="application/pdf"
        icon={<FilePen className="h-6 w-6" />}
        title="Pilih PDF"
        hint="Ketuk untuk membuka dokumen di Ruang Kerja"
        onFiles={openFile}
      />
      {startDocs.length > 0 ? (
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Atau buka dari Pustaka</p>
          <ul className="space-y-2">
            {startDocs.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => setFile({ name: d.name, bytes: d.bytes.slice(0) })}
                  className="flex w-full items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-3 text-left text-sm transition-colors duration-fast hover:bg-surface-2"
                >
                  <FilePen className="h-4 w-4 flex-none text-accent-strong" aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-semibold">{d.name}</span>
                  <span className="flex-none text-[11px] text-muted">
                    {d.pages ? `${d.pages} halaman · ` : ""}
                    {formatBytes(d.size)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  ) : (
    <>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg"
        className="hidden"
        onChange={(e) => {
          pickImage(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IconButton label="Halaman sebelumnya" onClick={() => setPageNumber((n) => Math.max(1, n - 1))} disabled={pageNumber <= 1}>
            <ChevronLeft className="h-5 w-5" />
          </IconButton>
          <span className="font-mono text-xs text-muted">
            HALAMAN {pageNumber} DARI {pageCount}
          </span>
          <IconButton
            label="Halaman berikutnya"
            onClick={() => setPageNumber((n) => Math.min(pageCount, n + 1))}
            disabled={pageNumber >= pageCount}
          >
            <ChevronRight className="h-5 w-5" />
          </IconButton>
        </div>
        <div className="flex items-center gap-1.5">
          <IconButton label="Perkecil" onClick={() => setZoom((z) => Math.max(50, z - 25))} disabled={zoom <= 50}>
            <ZoomOut className="h-4 w-4" />
          </IconButton>
          <span className="min-w-[44px] text-center font-mono text-xs text-muted">{zoom}%</span>
          <IconButton label="Perbesar" onClick={() => setZoom((z) => Math.min(250, z + 25))} disabled={zoom >= 250}>
            <ZoomIn className="h-4 w-4" />
          </IconButton>
          <button type="button" className="text-xs font-semibold text-accent-strong hover:underline" onClick={() => setZoom(100)}>
            Pas lebar
          </button>
        </div>
      </div>

      {thumbs.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Thumbnail halaman">
          {thumbs.map((t, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Ke halaman ${i + 1}`}
              aria-current={pageNumber === i + 1}
              onClick={() => setPageNumber(i + 1)}
              className={cx(
                "w-14 flex-none overflow-hidden rounded-sm border bg-white transition-colors duration-fast",
                pageNumber === i + 1 ? "border-accent-strong ring-2 ring-accent-strong" : "border-border"
              )}
            >
              <img src={t} alt="" className="block w-full" />
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[200px] flex-1">
          <Field label="Cari teks di PDF" htmlFor="ws-search">
            <Input
              id="ws-search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!e.target.value.trim()) {
                  setSearchResult(null);
                  setSearchQ("");
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void runSearch();
                }
              }}
              placeholder="Kata di dalam dokumen..."
              autoComplete="off"
            />
          </Field>
        </div>
        <Button variant="secondary" className="mb-4" loading={searching} onClick={() => void runSearch()}>
          <Search className="h-4 w-4" aria-hidden /> Cari
        </Button>
      </div>

      {activeSearch ? (
        matches.length === 0 ? (
          <p className="text-xs text-muted" role="status">
            Tidak ditemukan di teks PDF ini.
          </p>
        ) : (
          <div className="space-y-1.5">
            <p className="text-xs text-muted" role="status">
              {totalHits} kecocokan di {matches.length} halaman
            </p>
            <div className="flex flex-wrap gap-1.5">
              {matches.map((m) => (
                <button
                  key={m.page}
                  type="button"
                  onClick={() => setPageNumber(m.page)}
                  className={cx(
                    "max-w-full rounded-pill border px-2.5 py-1 text-[11px]",
                    pageNumber === m.page ? "border-accent-strong text-accent-strong" : "border-border text-muted hover:text-text"
                  )}
                >
                  Hal. {m.page} ({m.count}) ·{" "}
                  <span className="inline-block max-w-[200px] truncate align-bottom">{m.snippet}</span>
                </button>
              ))}
            </div>
          </div>
        )
      ) : null}

      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2" role="group" aria-label="Alat tambahan">
          <Pill active={tool === "text"} onClick={() => setTool(tool === "text" ? "select" : "text")}>
            Teks
          </Pill>
          <Pill active={tool === "highlight"} onClick={() => setTool(tool === "highlight" ? "select" : "highlight")}>
            Sorot
          </Pill>
          <Pill active={tool === "box"} onClick={() => setTool(tool === "box" ? "select" : "box")}>
            Kotak
          </Pill>
          <Pill
            active={tool === "image" && pendingImage !== null}
            onClick={() => {
              if (tool === "image" && pendingImage) {
                setTool("select");
                setPendingImage(null);
              } else {
                imageInputRef.current?.click();
              }
            }}
          >
            Gambar
          </Pill>
          <span className="text-xs text-muted">
            {tool === "text"
              ? "Ketuk halaman untuk menaruh teks."
              : tool === "highlight"
                ? "Ketuk halaman untuk menaruh sorotan."
                : tool === "box"
                  ? "Ketuk halaman untuk menaruh kotak."
                  : tool === "image" && pendingImage
                    ? "Ketuk halaman untuk menempelkan gambar."
                    : "Pilih alat lalu ketuk halaman. Seret elemen untuk memindahkan."}
          </span>
        </div>

        <div className="overflow-auto rounded-md border border-border bg-surface-2 p-2">
          {loadingPage && !preview ? (
            <Skeleton className="mx-auto aspect-[3/4] w-full max-w-md" />
          ) : preview ? (
            <div
              ref={previewRef}
              data-testid="ws-preview"
              onClick={place}
              className={cx("relative mx-auto select-none", tool !== "select" ? "cursor-crosshair" : "cursor-default")}
              style={{ width: `${zoom}%` }}
            >
              <img
                src={preview}
                alt={`Pratinjau halaman ${pageNumber}`}
                className="pointer-events-none block w-full rounded-sm bg-white"
              />
              {highlights.map((h, i) => (
                <div
                  key={i}
                  data-testid="ws-match"
                  className="pointer-events-none absolute rounded-[2px] bg-yellow-300/50"
                  style={{ left: `${h.xPct}%`, top: `${h.yPct}%`, width: `${h.wPct}%`, height: `${h.hPct}%` }}
                />
              ))}
              {placements
                .filter((p) => p.page === pageNumber)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`${TOOL_LABEL[p.kind]} di halaman ${p.page}${selectedId === p.id ? " (terpilih)" : ""}`}
                    aria-pressed={selectedId === p.id}
                    title="Seret untuk memindahkan. Tombol panah menggeser, Delete menghapus."
                    className={cx(
                      "absolute block cursor-grab touch-none select-none rounded-sm text-left focus-visible:outline-2 focus-visible:outline-focus active:cursor-grabbing",
                      selectedId === p.id && "ring-2 ring-accent-strong ring-offset-1 ring-offset-white"
                    )}
                    style={placementStyle(p)}
                    onPointerDown={(e) => onPlacementDown(e, p)}
                    onPointerMove={(e) => onPlacementMove(e, p)}
                    onPointerUp={() => onPlacementUp(p)}
                    onPointerCancel={() => onPlacementUp(p)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(p.id);
                    }}
                    onKeyDown={(e) => onPlacementKey(e, p)}
                  >
                    {p.kind === "text" ? p.text : null}
                    {p.kind === "image" ? (
                      <img src={p.dataUrl} alt="" draggable={false} className="pointer-events-none block w-full" />
                    ) : null}
                  </button>
                ))}
            </div>
          ) : (
            <p className="p-6 text-center text-sm text-muted">Halaman tidak bisa ditampilkan.</p>
          )}
        </div>
      </div>

      {sel ? (
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Elemen terpilih · halaman {sel.page}
          </p>
          {sel.kind === "text" ? (
            <>
              <Field label="Isi teks" htmlFor="ws-text">
                <Input id="ws-text" value={sel.text} onChange={(e) => updatePlacement(sel.id, { text: e.target.value })} />
              </Field>
              <div className="flex flex-wrap gap-3">
                <div className="w-28">
                  <Field label="Ukuran (pt)" htmlFor="ws-size">
                    <Input
                      id="ws-size"
                      type="number"
                      min={6}
                      max={96}
                      value={sel.size}
                      onChange={(e) => updatePlacement(sel.id, { size: Number(e.target.value) || 12 })}
                    />
                  </Field>
                </div>
                <Field label="Warna" htmlFor="ws-color">
                  <input
                    id="ws-color"
                    type="color"
                    value={sel.color}
                    onChange={(e) => updatePlacement(sel.id, { color: e.target.value })}
                    className="h-11 w-16 cursor-pointer rounded-md border border-input bg-bg p-1"
                  />
                </Field>
              </div>
            </>
          ) : sel.kind === "image" ? (
            <Field label={`Lebar gambar - ${sel.wPct}% halaman`} htmlFor="ws-width">
              <input
                id="ws-width"
                type="range"
                min={5}
                max={80}
                step={1}
                value={sel.wPct}
                onChange={(e) => updatePlacement(sel.id, { wPct: Number(e.target.value) })}
                className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-2 accent-accent-strong"
              />
            </Field>
          ) : (
            <Field label="Warna" htmlFor="ws-shape-color">
              <input
                id="ws-shape-color"
                type="color"
                value={sel.color}
                onChange={(e) => updatePlacement(sel.id, { color: e.target.value })}
                className="h-11 w-16 cursor-pointer rounded-md border border-input bg-bg p-1"
              />
            </Field>
          )}
          <Button variant="ghost" onClick={() => removePlacement(sel.id)}>
            <Trash2 className="h-4 w-4" aria-hidden /> Hapus elemen
          </Button>
        </div>
      ) : null}

      <Field
        label="Nama berkas keluaran"
        htmlFor="ws-name"
        hint="Teks dan bentuk ditambahkan sebagai lapisan di atas halaman asli; isi asli PDF tidak diubah."
      >
        <Input id="ws-name" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
    </>
  );

  return (
    <ToolPage
      title="Ruang Kerja"
      description="Baca, cari teks, dan tempelkan teks, gambar, sorotan, atau kotak di atas halaman PDF."
      action={
        result || !file ? undefined : (
          <Button className="w-full" disabled={placements.length === 0} loading={busy} onClick={save}>
            Simpan PDF
          </Button>
        )
      }
    >
      {body}
    </ToolPage>
  );
}
