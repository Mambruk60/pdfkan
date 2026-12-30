import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Download, Eye, FileText, FolderPlus, Printer, Share2, X } from "lucide-react";
import { Button, Field, IconButton, Input } from "../components/ui";
import { useToast } from "../components/Toast";
import { addLibraryDoc } from "../lib/library";
import { turunloadBytes } from "../lib/utils";
import type { ToolOutput } from "../lib/pdf";

/* ---------- page shell ---------- */
export function ToolPage({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-4 lg:px-8 lg:pt-6">
      <nav aria-label="Remah roti" className="flex items-center gap-1.5 text-xs text-muted">
        <a href="#/" className="hover:text-text">
          Alat
        </a>
        <span aria-hidden>/</span>
        <span className="text-text">{title}</span>
      </nav>

      <div className="mt-3 rounded-xl border border-border bg-surface/30">
        <header className="border-b border-border px-5 py-4">
          <h1 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
            {title}
            <span className="text-accent-strong">.</span>
          </h1>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </header>
        <div className="space-y-4 px-4 pb-24 pt-4 sm:px-5 sm:pt-5">{children}</div>
        {action ? (
          <div
            className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-3xl rounded-t-2xl border-t border-border bg-bg/95 px-4 pt-3 backdrop-blur sm:px-5"
            style={{
              bottom: "var(--keyboard-height, 0px)",
              paddingBottom: "calc(1rem + var(--safe-area-inset-bottom))",
              paddingLeft: "calc(1rem + var(--safe-area-inset-left))",
              paddingRight: "calc(1rem + var(--safe-area-inset-right))",
            }}
          >
            {action}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------- result ---------- */
export function ResultCard({ result, onReset }: { result: ToolOutput; onReset: () => void }) {
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const toast = useToast();
  const [saved, setSaved] = useState(false);

  useEffect(() => setSaved(false), [result]);

  const saveToLibrary = async () => {
    try {
      const { versioned } = await addLibraryDoc({
        name: result.name,
        mime: result.mime,
        bytes: result.bytes,
        source: "Hasil alat",
      });
      setSaved(true);
      toast(
        "success",
        versioned ? `${result.name} disimpan sebagai versi baru di Pustaka` : `${result.name} disimpan ke Pustaka`
      );
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Gagal menyimpan ke Pustaka");
    }
  };

  const share = async () => {
    try {
      const file = new File([result.bytes as BlobPart], result.name, { type: result.mime });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: result.name });
      } else {
        await navigator.share({ title: result.name, text: result.name });
      }
    } catch {
      /* the user cancelled the share sheet */
    }
  };

  const preview = () => {
    const url = URL.createObjectURL(new Blob([result.bytes as BlobPart], { type: result.mime }));
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const canPrint = result.mime === "application/pdf";

  // Print through a hidden frame holding the same PDF bytes. Nothing leaves the device.
  const print = () => {
    const url = URL.createObjectURL(new Blob([result.bytes as BlobPart], { type: result.mime }));
    const frame = document.createElement("iframe");
    frame.setAttribute("data-print-frame", "true");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    frame.onload = () => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
      } catch {
        /* the browser refused the dialog; the preview button still opens the PDF */
      }
    };
    frame.src = url;
    document.body.appendChild(frame);
    setTimeout(() => {
      frame.remove();
      URL.revokeObjectURL(url);
    }, 60_000);
  };

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div role="status" className="rounded-md bg-success/10 py-3 text-center text-[13px] font-semibold text-success">
        Siap disimpan
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-bg px-3 py-2.5 font-mono text-[13px]">
        <FileText className="h-4 w-4 flex-none text-muted" aria-hidden />
        <span className="truncate">{result.name}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" className="flex-1 basis-28" onClick={preview}>
          <Eye className="h-4 w-4" aria-hidden /> Pratinjau
        </Button>
        {canShare ? (
          <Button variant="secondary" className="flex-1 basis-28" onClick={share}>
            <Share2 className="h-4 w-4" aria-hidden /> Bagikan
          </Button>
        ) : null}
        {canPrint ? (
          <Button variant="secondary" className="flex-1 basis-28" onClick={print}>
            <Printer className="h-4 w-4" aria-hidden /> Cetak
          </Button>
        ) : null}
      </div>
      <Button className="mt-2 w-full" onClick={() => turunloadBytes(result.bytes, result.name, result.mime)}>
        <Download className="h-4 w-4" aria-hidden /> Unduh
      </Button>
      <Button variant="secondary" className="mt-2 w-full" onClick={saveToLibrary} disabled={saved}>
        <FolderPlus className="h-4 w-4" aria-hidden /> {saved ? "Tersimpan di Pustaka" : "Simpan ke Pustaka"}
      </Button>
      <Button variant="ghost" className="mt-2 w-full" onClick={onReset}>
        Mulai sesi baru
      </Button>
    </div>
  );
}

/* ---------- file card ---------- */
export function FileCard({
  name,
  meta,
  thumb,
  thumbStyle,
  badge,
  actions,
  onRemove,
}: {
  name: string;
  meta?: string;
  thumb?: string;
  thumbStyle?: CSSProperties;
  badge?: ReactNode;
  actions?: ReactNode;
  onRemove?: () => void;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-lg border border-border bg-surface px-4 py-3.5">
      <div className="grid h-[52px] w-10 flex-none place-items-center overflow-hidden rounded-sm border border-border bg-white">
        {thumb ? (
          <img src={thumb} alt="" className="h-full w-full object-cover" style={thumbStyle} />
        ) : (
          <FileText className="h-4 w-4 text-danger" aria-hidden />
        )}
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{name}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
          {badge}
          {meta}
        </div>
      </div>
      <div className="ml-auto flex items-center gap-1">
        {actions}
        {onRemove ? (
          <IconButton label={`Hapus ${name}`} onClick={onRemove}>
            <X className="h-4 w-4" />
          </IconButton>
        ) : null}
      </div>
    </div>
  );
}

/* ---------- single-file state ---------- */
export function useSingleFile() {
  const [file, setFile] = useState<{ name: string; bytes: ArrayBuffer } | null>(null);
  const onFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile({ name: f.name, bytes: await f.arrayBuffer() });
  };
  return { file, onFiles, reset: () => setFile(null) };
}

export function PageRangeField({
  id,
  value,
  onChange,
  pageCount,
  hint,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  pageCount: number;
  hint?: string;
}) {
  return (
    <Field
      label="Halaman yang diproses"
      htmlFor={id}
      hint={hint ?? `Contoh: 1-3,5. Kosongkan untuk semua halaman (${pageCount} halaman).`}
    >
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`semua (${pageCount} halaman)`}
        inputMode="numeric"
        autoComplete="off"
      />
    </Field>
  );
}

export function canvasToDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL("image/png");
}
