import { optimise } from "@jsquash/oxipng";

/**
 * Losslessly optimises PNG bytes with OxiPNG (WASM). Returns the smaller of
 * the optimised and original bytes; on any failure the original bytes win.
 */
export async function optimizePng(bytes: Uint8Array, level = 2): Promise<Uint8Array> {
  try {
    const input = bytes.slice().buffer as ArrayBuffer;
    const out = new Uint8Array(await optimise(input, { level }));
    if (out.byteLength > 0 && out.byteLength < bytes.byteLength && out[0] === 0x89 && out[1] === 0x50) {
      return out;
    }
    return bytes;
  } catch {
    return bytes;
  }
}
