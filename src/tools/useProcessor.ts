import { useCallback, useState } from "react";
import { useToast } from "../components/Toast";
import { useSettings } from "../lib/settings";
import { addHistory } from "../lib/history";
import { verifyOutput } from "../lib/jobs";
import { turunloadBytes } from "../lib/utils";
import type { ToolOutput } from "../lib/pdf";

/**
 * Runs one tool action and takes care of everything around it:
 * busy state, named errors, the success toast, history, auto-download.
 */
export function useProcessor(tool: { id: string; name: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ToolOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const { settings } = useSettings();

  const run = useCallback(
    async (fn: () => Promise<ToolOutput>) => {
      if (busy) return;
      setBusy(true);
      setError(null);
      try {
        const out = await fn();
        // Every output is verified before it is announced as ready.
        const checks = await verifyOutput(out);
        const failed = checks.find((c) => !c.ok);
        if (failed) throw new Error(`Hasil tidak lolos verifikasi: ${failed.detail}`);
        setResult(out);
        toast("success", `${out.name} siap`);
        try {
          await addHistory(
            {
              toolId: tool.id,
              toolName: tool.name,
              fileName: out.name,
              mime: out.mime,
              bytes: out.bytes.slice().buffer as ArrayBuffer,
            },
            settings.historyLimit
          );
        } catch {
          /* history is best-effort; never fail the tool over it */
        }
        if (settings.autoDownload) turunloadBytes(out.bytes, out.name, out.mime);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Terjadi kesalahan saat memproses";
        setError(msg);
        toast("error", msg);
      } finally {
        setBusy(false);
      }
    },
    [busy, settings, toast, tool.id, tool.name]
  );

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { busy, result, error, run, reset };
}
