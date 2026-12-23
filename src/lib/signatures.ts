import { getDb } from "./history";

export type SavedSignature = { id: string; dataUrl: string; createdAt: number };

export async function listSignatures(): Promise<SavedSignature[]> {
  const d = await getDb();
  const all = (await d.getAll("signatures")) as SavedSignature[];
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveSignature(dataUrl: string): Promise<void> {
  const d = await getDb();
  await d.put("signatures", { id: crypto.randomUUID(), dataUrl, createdAt: Date.now() });
}

export async function deleteSignature(id: string): Promise<void> {
  const d = await getDb();
  await d.delete("signatures", id);
}
