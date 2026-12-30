import { formatBytes } from "./utils";

/** Named error for local-storage quota problems, shown verbatim in toasts. */
export class StorageQuotaError extends Error {
  available: number | null;

  constructor(message: string, available: number | null = null) {
    super(message);
    this.name = "StorageQuotaError";
    this.available = available;
  }
}

const QUOTA_MESSAGE =
  "Penyimpanan lokal penuh. Hapus berkas lama di Pustaka atau Riwayat, lalu coba lagi.";

/** True when an IndexedDB/storage failure is a quota exhaustion. */
export function isQuotaError(err: unknown): boolean {
  if (err instanceof DOMException) {
    return err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED";
  }
  return err instanceof Error && /quota/i.test(err.message);
}

/** Remaining bytes of the origin storage quota, or null when unknowable. */
export async function storageAvailableBytes(): Promise<number | null> {
  try {
    const estimate = await navigator.storage.estimate();
    if (typeof estimate.quota !== "number" || typeof estimate.usage !== "number") return null;
    return Math.max(0, estimate.quota - estimate.usage);
  } catch {
    return null;
  }
}

/**
 * Throws a named StorageQuotaError when `bytesNeeded` does not fit in the
 * remaining quota. No-op when the quota cannot be estimated.
 */
export async function ensureStorageQuota(bytesNeeded: number): Promise<void> {
  const available = await storageAvailableBytes();
  if (available !== null && bytesNeeded > available) {
    throw new StorageQuotaError(
      `Penyimpanan lokal hampir penuh (${formatBytes(available)} tersisa). Hapus berkas di Pustaka atau Riwayat, lalu coba lagi.`,
      available
    );
  }
}

/** Converts a raw quota failure into a named, user-actionable error. */
export function toStorageError(err: unknown): Error {
  if (err instanceof StorageQuotaError) return err;
  if (isQuotaError(err)) return new StorageQuotaError(QUOTA_MESSAGE);
  return err instanceof Error ? err : new Error("Terjadi kesalahan saat menyimpan");
}
