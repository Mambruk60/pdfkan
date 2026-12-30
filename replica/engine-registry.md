# Engine registry & processing pipeline (pdfkan)

pdfkan runs entirely on the device: no server, no uploads. Every operation is a local
adapter behind one pipeline. This file is the map (PRD deliverable "ENGINE_REGISTRY.md").

## Pipeline (src/lib/jobs.ts + src/tools/useProcessor.ts)

```
validate input  ->  process (engine adapter)  ->  verify output  ->  result card / history / download
```

- **validate**: non-empty bytes, `%PDF-` header for PDF inputs, operation-specific checks.
- **process**: the operation `run()` (or a tool's `fn()` passed to `useProcessor`).
- **verify** (`verifyOutput`): re-reads every output before it is announced as ready.
  - `application/pdf` -> header + pdf-lib re-parse + at least one page
  - `text/*` -> decodes and is non-empty
  - `application/zip` / `.docx` / `.xlsx` -> `PK` magic
  - `image/png`, `image/jpeg` -> magic bytes
  - anything else -> non-empty
  A failed check throws a named error (`Hasil tidak lolos verifikasi: ...`); nothing is saved to history.
- **history / auto-download**: unchanged (`useProcessor`), IndexedDB `pdfkan` db v3.

Registered `Operation` objects (`runJob(op, input)`):
- `batch-teks`, `batch-kompres`, `batch-gelap` (src/lib/batch.ts) — used by the `#/batch` queue.
Tools in the 34-tool registry (`src/tools/registry.tsx`) call `useProcessor` and inherit the same output verification.

## Engines & adapters (src/lib/engines/)

| Engine / adapter | License | Weight | Capabilities in pdfkan | Used by |
| --- | --- | --- | --- | --- |
| @cantoo/pdf-lib 2.x | MIT | in bundle | read/write/rewrite PDFs, copy/rotate/crop/resize pages, merge/split, flatten forms, draw text/images/shapes, AES-256 encrypt/decrypt, permissions, metadata, searchable OCR text layer, templates, overlay bake | 30+ tools, Pustaka/workspace/creator, repair |
| pdf.js (pdfjs-dist 4.x) | Apache-2.0 | in bundle + worker | primary page rendering (canvas), text layer extraction, thumbnails, text search boxes, embedded image scan, table heuristics | previews, PDF ke Gambar/Teks, Ruang Kerja, Ekstrak Tabel, Ekstrak Gambar |
| **PDFium** (`@hyzyla/pdfium` 3.x, `engines/pdfium.ts`) | wrapper MIT; PDFium BSD-3/Apache | `pdfium.wasm` 5.2 MB, lazy | second engine: text extraction (PDF ke Teks engine picker + automatic fallback when pdf.js fails or returns no text) and page render fallback in `renderPage`/`renderPages` | PDF ke Teks, all previews via fallback |
| **qpdf** (`@mssio/qpdf-wasm` 1.1, qpdf 12.4.2, `engines/qpdf.ts`) | Apache-2.0 | `qpdf.wasm` 2.2 MB + its own worker, lazy; excluded from Vite optimizeDeps (resolves assets via import.meta.url) | `qpdf --check` for the inspection report; strict-password `decrypt` in Buka Kunci (INVALID_PASSWORD named, pdf-lib fallback); lossless `compress` compared against pdf-lib rebuild in Kompres "Kualitas tinggi" | Perbaiki PDF report, Buka Kunci, Kompres |
| **OxiPNG** (`@jsquash/oxipng` 2.3, `engines/oxipng.ts`) | Apache-2.0 (OxiPNG MIT) | wasm ~160 KB, lazy | lossless PNG optimisation; keeps the smaller of optimised/original | PDF ke Gambar (PNG), Ekstrak Gambar zip |
| **MozJPEG + Lanczos resize** (`@jsquash/jpeg` 1.6 + `@jsquash/resize` 2.1, `engines/imageOptimize.ts`) | Apache-2.0 / IJG+BSD-3+zlib (MozJPEG) | enc wasm ~246 KB, resize wasm ~34 KB, lazy, explicit WebAssembly.compile from `?url` | re-encodes embedded DCTDecode DeviceRGB/Gray JPEG image XObjects and rewrites the stream dict in place; downscales with Lanczos3 (WASM, canvas fallback) before encoding; never touches text/vector streams. Kompres "Kualitas tinggi" compares rebuild/qpdf/MozJPEG(+qpdf) at max 2200 px; target-size ladder steps quality 82→52% and max edge 2200→1150 px before any rasterization, so text stays selectable | Kompres PDF (high + target) |
| **docx** (`docx` 9.x, `lib/docx.ts`) | MIT | lazy dynamic import (separate chunk) | real WordprocessingML package: paragraphs with spacing, page breaks, native Word tables from detected tables, creator/title metadata | PDF ke Word |
| Ruled-table grid (own, `lib/tables.ts` + pdf.js render) | project code | 0 KB | renders each page at 1.5x, finds long thin horizontal/vertical dark runs (ruled lines), builds the row/column grid and assigns text items to cells (empty cells preserved). Pages without ruled lines fall back to the baseline/gap heuristic | Ekstrak Tabel (CSV/XLSX), PDF ke Word (tables) |
| tesseract.js 7.x | Apache-2.0 | models eng 2.95 MB + ind 1.19 MB under `public/tesseract/lang` | local OCR (Inggris / Indonesia / Inggris + Indonesia), word boxes for the invisible text layer | PDF ke Teks (OCR), OCR Searchable PDF |
| Scan cleanup (own, `src/lib/scanClean.ts`) | project code | 0 KB | grayscale + auto-contrast stretch (2%/98% percentiles), deskew by horizontal projection profile (-6..6°, 0.5° steps) before OCR | PDF ke Teks (OCR), OCR Searchable PDF ("Rapikan pindaian") |
| fflate | MIT | in bundle | ZIP read/write: split/image/batch zips, minimal DOCX (`docx.ts`) and XLSX (`xlsx.ts`) writers | zip outputs, PDF ke Word, Ekstrak Tabel (XLSX) |
| idb | ISC | in bundle | IndexedDB: history, historyText, signatures, library stores (db v3) | riwayat, tanda tangan, Pustaka |

No AI/LLM/generative services are used anywhere; OCR is the only model-based feature and runs locally.
All WASM binaries are shipped from the app's own origin (no CDN) and load lazily when the first operation needs them.

## Workers

| Worker | Source | Used by | Fallback |
| --- | --- | --- | --- |
| merge | `src/workers/merge.worker.ts` via `src/lib/mergeJob.ts` | Gabung PDF (copy pages + bake rotation) | main-thread `mergeLocally` |
| qpdf | bundled inside `@mssio/qpdf-wasm` (module worker) | `--check`, decrypt, compress | adapter calls are caught; pdf-lib/pdf.js paths remain |
| PDFium | none (main thread, lazy wasm) | text/render fallback | pdf.js remains primary |

`mergePdfsInWorker` announces `pdfkan:merge-engine` (`worker` or `main`) for tests.

## Next engine candidates (spiked, not yet integrated)

- **pdfcpu WASM** — spiked the official `pdfcpu_0.16.4_Js_wasm` release: `pdfcpu.wasm` is 32.5 MB and exports only `run/resume/getsp/mem` (a plain Go main build), the archive ships no `wasm_exec.js` and no filesystem shim. It would need a custom Go wasm runtime + in-memory FS wrapper for marginal gains over qpdf + pdf-lib. Deferred.
- **OpenCV.js** (Apache-2.0, ~8 MB) — only if canvas scan cleanup proves insufficient (deskew/binarize already work in `scanClean.ts`).

## Rejected (license / size / runtime)

- **MuPDF, Ghostscript** — AGPL, incompatible with a commercial product.
- **LibreOffice WASM** — hundreds of MB, not viable for a PWA/mobile app.
- **PDFBox, veraPDF, tabula/camelot** — JVM/Python runtimes; no PDF/A certification claims.
- **ImageMagick native** — replaced by OxiPNG / canvas / future OpenCV.js.
