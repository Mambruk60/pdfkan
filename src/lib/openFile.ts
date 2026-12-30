export type IncomingFile = { name: string; bytes: ArrayBuffer };

let pending: IncomingFile | null = null;
const listeners = new Set<(file: IncomingFile) => void>();

/**
 * Hands a file from outside the app (Android intent, PWA file handler) to
 * Ruang Kerja. If the workspace is not mounted yet the file waits in a queue.
 */
export function deliverFile(file: IncomingFile): void {
  if (listeners.size > 0) {
    listeners.forEach((l) => l(file));
  } else {
    pending = file;
  }
  if (window.location.hash !== "#/workspace") window.location.hash = "/workspace";
}

export function takePendingFile(): IncomingFile | null {
  const p = pending;
  pending = null;
  return p;
}

export function onIncomingFile(listener: (file: IncomingFile) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
