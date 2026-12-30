import { Capacitor, registerPlugin } from "@capacitor/core";
import { deliverFile } from "./openFile";

type PendingFile = { name: string; mime: string; data: string };

type FileReceiverPlugin = {
  getPendingFile(): Promise<PendingFile | null | undefined>;
  addListener(
    eventName: "fileReceived",
    cb: (file: PendingFile) => void
  ): Promise<{ remove: () => Promise<void> } | void>;
};

// Custom Android plugin (FileReceiverPlugin.java). Methods are only called on native.
const FileReceiver = registerPlugin<FileReceiverPlugin>("FileReceiver");

function base64ToBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

function fromNative(p: PendingFile) {
  return { name: p.name || "dokumen.pdf", bytes: base64ToBuffer(p.data) };
}

async function initNative(): Promise<void> {
  try {
    const pending = await FileReceiver.getPendingFile();
    if (pending && pending.data) deliverFile(fromNative(pending));
    await FileReceiver.addListener("fileReceived", (p) => {
      if (p && p.data) deliverFile(fromNative(p));
    });
  } catch {
    /* native bridge missing: running as a plain web page */
  }
  try {
    const { App } = await import("@capacitor/app");
    await App.addListener("backButton", (ev) => {
      const hash = window.location.hash || "#/";
      if (ev.canGoBack) {
        window.history.back();
      } else if (hash !== "#/" && hash !== "#") {
        window.location.hash = "#/";
      } else {
        void App.exitApp();
      }
    });
  } catch {
    /* back button integration is Android-only */
  }
}

type LaunchQueue = {
  setConsumer: (cb: (params: { files: Array<{ getFile: () => Promise<File> }> }) => void) => void;
};

/** PWA file handlers: Chrome/Android can launch the installed app with PDF files. */
async function initWebFileHandling(): Promise<void> {
  const lq = (window as unknown as { launchQueue?: LaunchQueue }).launchQueue;
  if (!lq) return;
  lq.setConsumer(async (params) => {
    for (const handle of params.files ?? []) {
      try {
        const f = await handle.getFile();
        deliverFile({ name: f.name, bytes: await f.arrayBuffer() });
      } catch {
        /* unreadable file handle: ignore */
      }
    }
  });
}

/** Wires platform integration. A safe no-op on plain desktop browsers. */
export function initPlatform(): void {
  void initWebFileHandling();
  if (Capacitor.isNativePlatform()) void initNative();
}
