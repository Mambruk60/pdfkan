import { useState, type ReactNode } from "react";
import { Download, Eye, FileText, Share2, X } from "lucide-react";
import { Button, IconButton } from "../components/ui";
import { downloadBytes } from "../lib/utils";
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
    <div className="mx-auto flex min-h-[calc(100dvh-var(--header-h))] w-full max-w-3xl flex-col px-4 pb-36">
      <header className="pb-6 pt-8 text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
          <span className="text-accent-strong">.</span>
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
      </header>
      <div className="flex-1 space-y-4">{children}</div>
      {action ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/90 backdrop-blur">
          <div className="mx-auto max-w-3xl px-4 py-3">{action}</div>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- result ---------- */
export function ResultCard({ result, onReset }: { result: ToolOutput; onReset: () => void }) {
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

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

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div role="status" className="rounded-md bg-success/10 py-3 text-center text-[13px] font-semibold text-success">
        Ready to save
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-bg px-3 py-2.5 font-mono text-[13px]">
        <FileText className="h-4 w-4 flex-none text-muted" aria-hidden />
        <span className="truncate">{result.name}</span>
      </div>
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={preview}>
          <Eye className="h-4 w-4" aria-hidden /> Preview
        </Button>
        {canShare ? (
          <Button variant="secondary" className="flex-1" onClick={share}>
            <Share2 className="h-4 w-4" aria-hidden /> Share
          </Button>
        ) : null}
      </div>
      <Button className="mt-2 w-full" onClick={() => downloadBytes(result.bytes, result.name, result.mime)}>
        <Download className="h-4 w-4" aria-hidden /> Download
      </Button>
      <Button variant="ghost" className="mt-2 w-full" onClick={onReset}>
        Start a new session
      </Button>
    </div>
  );
}

/* ---------- file card ---------- */
export function FileCard({
  name,
  meta,
  thumb,
  badge,
  actions,
  onRemove,
}: {
  name: string;
  meta?: string;
  thumb?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  onRemove?: () => void;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-lg border border-border bg-surface px-4 py-3.5">
      <div className="grid h-[52px] w-10 flex-none place-items-center overflow-hidden rounded-sm border border-border bg-white">
        {thumb ? (
          <img src={thumb} alt="" className="h-full w-full object-cover" />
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
          <IconButton label={`Remove ${name}`} onClick={onRemove}>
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

export function canvasToDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL("image/png");
}
