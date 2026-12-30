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
  - `application/zip` / `.docx` -> `PK` magic
  - `image/png`, `image/jpeg` -> magic bytes
  - anything else -> non-empty
  A failed check throws a named error (`Hasil tidak lolos verifikasi: ...`); nothing is saved to history.
- **history / auto-download**: unchanged (`useProcessor`), IndexedDB `pdfkan` db v3.

Registered `Operation` objects (`runJob(op, input)`):
- `batch-teks`, `batch-kompres`, `batch-gelap` (src/lib/batch.ts) — used by the `#/batch` queue.
Tools in the 34-tool registry (`src/tools/registry.tsx`) call `useProcessor` and inherit the same output verification.

## Workers

| Worker | File | Used by | Fallback |
| --- | --- | --- | --- |
| merge | `src/workers/merge.worker.ts` via `src/lib/mergeJob.ts` | Gabung PDF (copy pages + bake per-file rotation, save) | main-thread `mergeLocally` when Workers fail |

`mergePdfsInWorker` announces `pdfkan:merge-engine` (`worker` or `main`) for tests/telemetry-free debugging.
pdf.js also renders/reads in its own bundled worker (`pdf.worker.min-*.mjs`, served from the app origin).

## Engines & licenses

| Engine | License | Capabilities in pdfkan | Used by |
| --- | --- | --- | --- |
| @cantoo/pdf-lib 2.x | MIT | read/write/rewrite PDFs, copy/rotate/crop/resize pages, merge/split, flatten forms, draw text/images/shapes, AES-256 encrypt/decrypt, permissions, metadata, searchable OCR text layer, templates, overlay bake | 30+ tools, Pustaka/workspace/creator, merge worker |
| pdf.js (pdfjs-dist 4.x) | Apache-2.0 | page rendering (canvas), text layer extraction, thumbnail rendering, text search boxes, embedded image scan (operator list) | all previews, PDF ke Gambar/Teks, Ruang Kerja, Ekstrak Tabel, Ekstrak Gambar, perbaikan |
| tesseract.js 7.x | Apache-2.0 | local OCR, word boxes for invisible text layer; language models eng + ind vendored under `public/tesseract/lang` (`@tesseract.js-data/eng` 2.95 MB, `ind` 1.19 MB, best_int 4.0.0) | PDF ke Teks (OCR), OCR Searchable PDF |
| fflate | MIT | ZIP write (split results, image exports, batch zip), ZIP read (e.g. docx container) | zip outputs, `docx.ts` |
| idb | ISC | IndexedDB wrapper: history, historyText, signatures, libraryDocs/Folders/Text/Versions (db v3) | riwayat, tanda tangan, Pustaka |
| docx (own writer, `src/lib/docx.ts`) | project code | minimal .docx (OOXML zip) writer | PDF ke Word |

No AI/LLM/generative services are used anywhere; OCR is the only model-based feature and runs locally.

## Resource & platform notes

- Everything ships static (PWA, `docs/app` for GitHub Pages); the Android wrapper is Capacitor (`android/`).
- Heavy page rasterization runs on the main thread with the UI kept responsive by async steps and progress text; PDF merging is off-main-thread via the merge worker.
- Optional cloud processing, PostgreSQL, Tauri desktop shell and a public REST API are intentionally **not** part of pdfkan (see `replica/architecture.md`).
