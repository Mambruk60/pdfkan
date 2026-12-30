# Build log

Stack: React + TypeScript + Vite + Tailwind (PWA), pdf-lib + pdf.js + fflate + idb.
Tokens from `replica/design/`. Screenshots in `replica/clone-screens/`.

| ID | date | status | what is missing / notes |
| --- | --- | --- | --- |
| S01 Home | 2026-12-23 | done | search, category filters, module count, no-results reset. |
| S02 Merge | 2026-12-23 | done | multi-file list, reorder, remove, rename, result, history. Page thumbnails on file cards not done. |
| S03 Split | 2026-12-23 | done | page grid, select all/clear, range + apply, one-doc/ZIP. Thumbnails capped at 60 pages. |
| S04 Protect | 2026-12-23 | partial | stub screen; pdf-lib cannot write encrypted PDFs, needs a wasm/native engine. |
| S05 Compress | 2026-12-23 | partial | rebuild strategy with keep-original guard; no high/standard/smallest tiers yet. |
| S06 Unlock | 2026-12-23 | partial | stub screen; needs decryption engine. |
| S07 Rotate | 2026-12-23 | done | per-page 90° rotation with live preview. |
| S08 Rearrange | 2026-12-23 | partial | arrow reorder only; drag and drop not done. |
| S09 Page Numbers | 2026-12-23 | done | position, format, start number. |
| S10 Watermark | 2026-12-23 | done | text, opacity; diagonal stamp. |
| S11 Metadata | 2026-12-23 | done | read, edit and wipe; default author prefill. |
| S12 Signature | 2026-12-23 | partial | stub screen; pad + placement layer not done. |
| S13 Grayscale | 2026-12-23 | done | rasterizes pages, disclosed in the UI. |
| S14 PDF to Image | 2026-12-23 | done | DPI, JPG/PNG, ZIP or separate downloads. |
| S15 Image to PDF | 2026-12-23 | done | JPG/PNG/WebP (WebP rasterized to JPEG). |
| S16 Extract Images | 2026-12-23 | partial | stub screen; image-object scanner not done. |
| S17 PDF to Text | 2026-12-23 | partial | fast scan done; Deep OCR not wired. |
| S18 Repair | 2026-12-23 | partial | rebuild-and-save only. |
| S19 About | 2026-12-23 | done | own copy, credits, privacy pillars. |
| S20 Settings | 2026-12-23 | done | theme, haptics, auto-download, author, history limit/wipe, danger zone. |
| S21 Thanks | 2026-12-23 | done | empty-supporters state. |
| S22 Activity | 2026-12-23 | done | history list, redownload, delete, clear. |
| S23/S24 Menus | 2026-12-23 | done | grouped tool switcher. |

## Known gaps / harder than expected

- Protect/Unlock need a real encryption engine; pdf-lib cannot write encrypted files. This is the biggest engine gap.
- After a result, the bottom action button stays visible next to the result card (polish, not parity-critical yet).
- Mobile width (390px) not verified yet; only desktop width.
- OCR assets (~30 MB) and license review not started.
- Bundle is ~1 MB; pdf.js should be code-split before shipping.
- Drag-and-drop reorder, page thumbnails on file cards, and inline result preview are missing.

## Round 2 - closing the parity gaps (2026-12-23)

- S12 Signature: done. Draw pad, upload, saved-signature library (IndexedDB), page placement with overlay, sign and save.
- S16 Extract Images: done. pdf.js operator-list scan, PNG export, ZIP; mask/grayscale image kinds skipped.
- S08 Rearrange: done. Drag and drop plus the arrow buttons (keyboard path kept).
- S02 Merge: drag reorder added; still no page thumbnails or per-file rotate.
- S05 Compress: 3 strategy tiers (rebuild / 150 DPI flatten / 96 DPI flatten). Lower tiers rasterize, so text stops being selectable - it is disclosed in the UI.
- Result card: Preview (new tab), Share, Download.
- BUG-003 and BUG-004 fixed.
- e2e grew to 81 tests: signature, extract images, compress tier, 21-route mobile viewport spec, 21-route axe spec. All pass.
- Still open: Protect/Unlock (no encryption engine), Deep OCR, per-file unlock, Android wrapper, PWA install verification.

## Round 3 - must-have engine work (2026-12-23)

- Engine swap: pdf-lib -> @cantoo/pdf-lib (MIT fork with real PDF crypto). qpdf-wasm was dropped: it needs SharedArrayBuffer (cross-origin isolation), which simple PWA hosting cannot provide.
- S04 Protect: done. AES-256, password + confirm, refuses already-locked inputs, no-recovery warning.
- S06 Unlock: done. Password-verified load, wrong password named, re-saves decrypted.
- S18 Repair: improved (lenient parse + full rewrite), still partial.
- No stub screens remain.
- e2e: 84 passed (round-trip protect -> unlock, wrong password, mismatch disabled).

## Round 4 - structure and language (2026-12-23)

- New structure, deliberately different from the original: persistent left sidebar (grouped tools + search), a numbered tool directory instead of a card grid, tool screens as a framed workspace with breadcrumb and an inline sticky action (no fixed bottom bar), and Activity as a full page (#/activity) instead of a slide-over.
- The whole UI is now Indonesian: shell, 17 tools, settings, about, thanks, welcome, errors, toasts, document title and manifest.
- The owner's chosen headline line is kept verbatim.
- e2e specs updated to the Indonesian labels: 84 passed.
- Known leftovers: history entries saved earlier keep their old English tool names (stored data, not UI).

## Round 5 - deploy blockers (2026-12-23)

- Repair: rebuild + recovery verified on a file with a fully broken xref table (2 e2e tests). A last-resort image-salvage fallback exists but could not be triggered in tests because pdf-lib already recovers from simple corruption.
- Privacy policy (#/privacy) and terms (#/terms) pages added, with a visible pre-release note on the terms page (operator identity, contact and jurisdiction must be filled by the owner before launch).
- Brand assets generated from the tokens (no original assets): icon 1024/512/192/apple-touch, OG image 1200x630, manifest icons and OG meta tags.

## Round 6 - 16 new tools, 33 in total (2026-12-28)

- New Edit tools: Hapus Halaman (with blank-page detection), Sisipkan PDF, Potong PDF (manual crop + auto white margins), Ubah Ukuran PDF (A4/Letter/Legal/A3/A5), N-Up (2/4/6/9), Booklet PDF, Header & Footer, Isi Formulir PDF (fill + flatten), Stempel Gambar, Bandingkan PDF.
- New Secure tools: Sensor PDF (content removed, not just covered), Batasi PDF (owner password + print/copy/edit permissions), Bersihkan PDF (metadata, attachments, scripts, annotations, thumbnails).
- New Convert tools: PDF ke Word (.docx), Mode Gelap PDF, OCR Searchable PDF (invisible text layer per page).
- New engines/libs: `compress.ts` target-size search (200/500/900 KB or custom), `ocr.ts` + `ocrPdf.ts` (tesseract.js with eng model vendored under `public/tesseract`), `compare.ts`, `docx.ts`, `sanitize.ts`.
- Existing tools picked up the fix-plan asks: Compress to a target size; Split per N pages / per file size; PDF to Text and PDF to Word rewired to the real OCR engine.
- Android wrapper scaffolded with Capacitor (`android/`, `capacitor.config.ts`); PWA assets for the new tools refreshed (`docs/app` rebuilt, sw cache bumped).
- e2e specs f20-f25 added (advanced tools, compress target, OCR searchable, compare, sanitize, split modes, real Deep OCR); a11y and mobile viewport specs now cover all 37 routes.
- features.csv rows 52-58 updated; README tools table and roadmap updated.

## Round 7 - upgrades to existing tools (2026-12-29)

- Gabung PDF: first-page thumbnails, per-file 90° rotation (baked into the merged pages), async thumbnail loading so files stay instant.
- Tanda Tangan: place, drag, keyboard-nudge (arrows, Shift = 5%) and delete placements; white-paper backgrounds are cropped and knocked out to transparent for uploaded signatures; remaining English labels translated.
- PDF ke Gambar & PDF ke Teks: shared page-range field (`1-3,5`, empty = all) with validation; PDF to Image names files by real page number and shows progress.
- Gambar ke PDF: page size (Ikut gambar / A4 / Letter), margins (0/10/20 mm), thumbnails, drag + arrow reorder, Indonesian count label.
- Putar PDF: "Putar semua 90°" and "Reset putaran"; rotations cover all pages while previews stay capped at 60.
- Polish: fixed the `naikpercase` utility typo to `uppercase` across 16 files; Extract Images count in Indonesian.
- Fixtures: `scripts/make-test-images.py` creates `test-tall.png` and `signature-white.png`.
- e2e grew to 157 tests (new `f26-tool-upgrades.spec.ts`, plus merge/signature/image-to-pdf additions); all pass. Typecheck + build clean.
- docs/app rebuilt from `vite build --base=./` (assets + index + sw cache v4); `public/tesseract` copied next to the web demo so OCR works on Pages.

## Round 8 - print and full-text history search (2026-12-30)

- Result card: "Cetak" button for PDF results prints through a hidden frame holding the same result bytes (nothing leaves the device); shown next to Preview/Share, wraps on narrow widths.
- Aktivitas: search box filters saved history by file name, tool name, text-result content, and PDF text. PDF text is extracted lazily only while a search is active (pdf.js) and cached in a new `historyText` IndexedDB store (db v2, migrated from v1 in place). Deleting, clearing, pruning and auto-wipe all drop the cached text with the entry.
- Search shows live "N dari M berkas cocok" plus indexing progress, and a named no-match state.
- e2e: new `f27-print-search.spec.ts` (print frame + name/tool/text/PDF-content search, cached text removed with the entry, axe scan on the busy state). Suite now 159 tests, all pass.
- features.csv fix-plan rows 5 (#75) and 6 (#72) marked done; README and docs/app refreshed (sw cache v5).

## Round 9 - Pustaka: local document library (2026-12-30)

- New `#/library` page ("Pustaka") backed by IndexedDB db v3 (migrated in place): stores `libraryDocs`, `libraryFolders`, `libraryText`, `libraryVersions`.
- Add documents by picking PDFs on the page, or save any tool result from the result card ("Simpan ke Pustaka", disabled once saved for that result).
- Organize: folders (create, assign per doc, delete folder returns docs to Semua), comma-separated tags, favorite star, filters Semua/Favorit/folders/Sampah with live counts, plus document count and total size.
- Search across file name, source, tags, folder name, text results and PDF text (lazy pdf.js extraction, one file at a time, cached in `libraryText`; status shows "mengindeks teks PDF (N tersisa)"). Cache is dropped when a document is replaced or deleted.
- Versions: saving or uploading a file whose name matches an active document keeps the previous bytes as an older version (v2, v3, ...); the doc card shows "N versi lama" with per-version download (`name-vN.ext`).
- Trash: move to Sampah, restore, permanent delete, empty trash. Any doc re-downloads with its original name.
- Settings > Hapus semua data now clears the library too; Privacy page lists the library; sidebar gets a Pustaka link.
- e2e: new `f28-library.spec.ts` (library flow + axe on the populated page, save-from-tool + versioning checked by real page counts, trash lifecycle). a11y/mobile route lists include `/library`. Suite now 164 tests, all pass.
- README, features.csv, sw cache v6 and docs/app refreshed.

## Round 10 - PDF Workspace: Ruang Kerja and Buat PDF (2026-12-30)

- New `#/workspace` ("Ruang Kerja"): page viewer rendered with pdf.js (page nav, thumbnails up to 60 pages, zoom 50-250% plus "Pas lebar", `HALAMAN X DARI N`), open from upload or straight from a Pustaka document.
- Find text: case-insensitive search over the text layer returns hit counts and snippets per page, jumps to the first matching page, and draws highlight boxes over matching items.
- Overlay editor: place text, PNG/JPG image, highlight, or box by picking a tool and tapping the page; drag or arrow-key nudge (Shift = 5%), Delete removes, properties panel edits text/size/color/width. "Simpan PDF" bakes the overlays into the pages with pdf-lib (`workspace.ts`); the original text is untouched and the UI says so.
- New `#/create` ("Buat PDF"): template-based creator for Surat (title, number, date, recipient, wrapped body, sender), Sertifikat (A4 landscape with frame, recipient name, description, issuer, date), and Kwitansi (receipt with amount, purpose, date, receiver). Built with pdf-lib (`creator.ts`), validated fields with named errors, output runs through the shared ResultCard (download, print, save to Pustaka).
- Sidebar gains Ruang Kerja and Buat PDF links; both routes are in the a11y and 390px specs.
- e2e: `f29-workspace.spec.ts` (viewer/zoom/thumbnails/search + axe, overlay bake verified by real PDF text extraction per page, open from Pustaka) and `f30-create.spec.ts` (letter validation + pages, certificate landscape size, receipt content). Suite now 174 tests, all pass.
- README, features.csv, sw cache v7 and docs/app refreshed.

## Round 11 - advanced processing: tables, inspection, Indonesian OCR, batch (2026-12-30)

- OCR languages: vendored the Indonesian tesseract model (`@tesseract.js-data/ind`, 4.0.0_best_int → `public/tesseract/lang/ind.traineddata.gz`, 1.2 MB); `ocr.ts` caches one worker per language; language picker (Inggris / Indonesia / Inggris + Indonesia) on PDF ke Teks (OCR mode) and OCR Searchable PDF; default stays Inggris.
- New tool Ekstrak Tabel (`#/extract-tables`, 34 tools total): heuristic rows/columns from pdf.js text positions (baseline rows, column split on clear horizontal gaps), CSV output with quoting, preview table + summary (tables/rows), named error when nothing looks like a table.
- Perbaiki PDF: read-only inspection report before repair (`inspect.ts`): size, header/version, %%EOF marker, xref table validation (classic tables and xref streams; counts entries not pointing at objects), structure load + page count, encryption state, title/author. The corrupt fixture is named precisely: "Tabel xref rusak: N dari M entri...".
- New Batch page (`#/batch`): sequential queue over multiple PDFs with three operations (Ekstrak teks .txt, Kompres PDF standar, Mode gelap PDF), per-file status (menunggu / memproses / selesai / gagal: alasan), remove individual files, re-run on operation change, ZIP with unique output names through the shared ResultCard.
- e2e: `f31-extract-tables.spec.ts`, `f32-repair-report.spec.ts` (with axe on the report), `f33-batch.spec.ts` (ZIP contents verified with fflate, dark PDFs parsed with pdf-lib), `f34-ocr-indonesian.spec.ts` (real Indonesian OCR on a generated image-only PDF + searchable OCR language picker). `/extract-tables` and `/batch` added to a11y and mobile route specs. Suite now 186 tests, all pass.
- README, features.csv, landing page tool count (17 → 34), sw cache v8 and docs/app refreshed.

## Round 12 - infrastructure: job pipeline, output verification, merge worker (2026-12-30)

- New `src/lib/jobs.ts`: Processing Registry contract (`Operation`), `runJob(op, input)` = validate (non-empty, `%PDF-` header) -> run -> verify, and `verifyOutput`: PDFs are re-parsed with pdf-lib (header + pages >= 1), text outputs must decode non-empty, zip/docx must carry PK magic, PNG/JPEG magic bytes. Failures throw `Hasil tidak lolos verifikasi: ...` with a named detail.
- `useProcessor` now runs `verifyOutput` on every tool result before "Siap disimpan" / history / auto-download - all 34 tools inherit the same integrity gate.
- Gabung PDF runs in a module Web Worker (`src/workers/merge.worker.ts`, wrapped by `src/lib/mergeJob.ts`) for copy pages + per-file rotation bake; falls back to the main thread when Workers fail and announces `pdfkan:merge-engine` (`worker` / `main`).
- Batch operations are registered `Operation` objects (`batch-teks`, `batch-kompres`, `batch-gelap`) executed through `runJob`.
- About page: new "Satu jalur untuk setiap operasi" section + tesseract.js credit; `replica/engine-registry.md` documents the pipeline, workers, engines and licenses (PRD ENGINE_REGISTRY deliverable).
- e2e: `f35-jobs.spec.ts` (merge asserts the worker engine and a valid 5-page PDF; batch failure on an image-only PDF yields the named error and no result). Suite now 188 tests, all pass.
- README, features.csv, sw cache v9 and docs/app refreshed.

## Round 13 - platform: Android intents, back button, PWA file handlers, first APK build (2026-12-30)

- Android manifest: intent filters for `ACTION_VIEW` (content/file, `application/pdf`) and `ACTION_SEND` (`application/pdf`) so pdfkan shows up in "open with" and the share sheet for PDFs.
- Native plugin `FileReceiverPlugin.java` (Capacitor 9): captures the launch intent and new intents (`handleOnNewIntent`, `singleTask`), reads the URI via ContentResolver (display name + bytes, base64), exposes `getPendingFile()` and a `fileReceived` event when the web app is already running. Registered in `MainActivity.onCreate` before `super.onCreate`.
- JS bridge `src/lib/native.ts` + open queue `src/lib/openFile.ts`: native pending file -> Ruang Kerja; `@capacitor/app` `backButton` (history back, then home, exit at app root); PWA side: `launchQueue` consumer + `file_handlers` for `application/pdf` in `manifest.webmanifest`. WorkspacePage consumes pending/incoming files and resets to them.
- Built the first debug APK for real: `npm run build` -> `npx cap sync android` -> `./gradlew assembleDebug` (Gradle 9.9.2, JDK 17, Android SDK platform 37) -> `android/app/build/outputs/apk/debug/app-debug.apk` (18.2 MB). Verified with aapt2: package `app.pdfkan`, label pdfkan, launchable `app.pdfkan.MainActivity`, VIEW + SEND intent filters with `application/pdf`; FileReceiverPlugin + MainActivity present in classes7.dex. A copy sits at the repo root as `pdfkan-debug.apk` (gitignored via `*.apk`); publishing to GitHub Releases is still open.
- e2e: `f36-platform.spec.ts` (stubbed `launchQueue` feeds a PDF while on Pustaka -> app routes to `#/workspace` and renders "HALAMAN 1 DARI 2"; manifest registers `.pdf`). Suite now 190 tests, all pass.
- README (Android build steps, structure, roadmap), features.csv (file manager / back button = yes, APK build row), sw cache v10, manifest with file_handlers in `docs/app`, docs/app rebuilt.

## Round 14 - precision engines: PDFium, qpdf, OxiPNG, scan cleanup, XLSX (2026-12-30)

- **PDFium WASM** (`@hyzyla/pdfium` 3.0.1, wasm 5.2 MB lazy): `src/lib/engines/pdfium.ts`; `extractText(bytes, pages, engine)` gains an engine (`auto` = pdf.js then PDFium fallback when pdf.js fails or finds no text; `pdfium` = PDFium first); `renderPage`/`renderPages` fall back to PDFium when pdf.js throws. PDF ke Teks gets a "Mesin teks" picker (Otomatis / PDFium).
- **qpdf WASM** (`@mssio/qpdf-wasm` 1.1.0, qpdf 12.4.2, wasm 2.2 MB in its own worker; added to `optimizeDeps.exclude` so Vite does not pre-bundle its `import.meta.url` assets): `qpdf --check` becomes the "Pemeriksaan qpdf" row in the repair report (corrupt fixture reported as `qpdf: unable to find /Root dictionary`); Buka Kunci decrypts with qpdf first (`INVALID_PASSWORD` named, pdf-lib fallback); Kompres "Kualitas tinggi" compares qpdf's lossless compress against the pdf-lib rebuild and keeps the smaller.
- **OxiPNG WASM** (`@jsquash/oxipng` 2.3): `optimizePng` losslessly optimizes PNG bytes (returns the smaller valid PNG, original on failure); applied to PDF ke Gambar (PNG) and Extract Images zip.
- **Scan cleanup** (`src/lib/scanClean.ts`, plain canvas): grayscale + auto-contrast (2%/98% percentiles) + projection-profile deskew (-6..6°, 0.5° steps, 600 px estimate grid). Checkbox "Rapikan pindaian" (default on) in PDF ke Teks OCR mode and OCR Searchable PDF.
- **XLSX export**: minimal OOXML writer (`src/lib/xlsx.ts`, fflate) with one sheet per detected table, inline strings and numeric cells; Extract Tables gains a format picker (CSV default, Excel XLSX).
- e2e: `f37-pdfium.spec.ts` (PDFium extraction + picker), `f38-scan-clean.spec.ts` (5°-tilted scan -> deskew -> Indonesian OCR), f07 PNG header check, f31 XLSX workbook check, f32 qpdf rows, f03 unlock through qpdf, f02 compress high with qpdf. Suite now 195 tests, all pass.
- README, features.csv, `replica/engine-registry.md` (integrated + next candidates + rejected), sw cache v11, docs/app rebuilt (wasm assets emitted).

## Round 15 - MozJPEG image recompression + docx-based Word export (2026-12-30)

- `src/lib/engines/imageOptimize.ts` (`@jsquash/jpeg` MozJPEG WASM, explicit WebAssembly.compile from `?url`, added to optimizeDeps.exclude): walks indirect objects, finds eligible `/Subtype /Image` streams (DCTDecode, DeviceRGB/Gray, 8-bit, no SMask/Mask/Decode/DecodeParms, > 8 KB), decodes with createImageBitmap, optional downscale to maxDim 2200, re-encodes with MozJPEG and rewrites Width/Height/Filter/ColorSpace/BitsPerComponent in place via `updateContents`; keeps an image only when >= 3% smaller. Text and vector streams are never touched.
- Kompres "Kualitas tinggi" now takes the smallest of pdf-lib rebuild, qpdf compress, and MozJPEG(+qpdf) results. Target-size compress (`compress.ts`) gains a MozJPEG ladder (82→72→62→52%) before the rasterization steps: when images alone can hit the target the text layer stays selectable ("Target tercapai (gambar dioptimalkan (kualitas N%))").
- PDF ke Word now uses the `docx` library (9.22, MIT, lazy dynamic chunk): paragraph spacing, real page breaks, document metadata, and detected tables are inserted as native Word tables (`<w:tbl>`) on the page they came from (fast mode). Info line shows the table count.
- e2e: `f39-mozjpeg-compress.spec.ts` (noise-photo PDF merged with a text PDF: high tier shrinks > 15% and text still extracts; 500 KB target reached via image ladder with text still extractable) and `f40-docx-tables.spec.ts` (table PDF -> docx contains `<w:tbl>` with Apel/15000/Nama). Suite now 198 tests, all pass.
- README, features.csv, `replica/engine-registry.md`, sw cache v12, docs/app rebuilt.

## Round 16 - ruled-grid table detection + pdfcpu spike (2026-12-30)

- `lib/tables.ts`: pages are rendered at 1.5x and scanned for long thin dark horizontal/vertical runs (ruled lines); crossing lines form table grids (x/y boundaries), text items are mapped to cells by their center, so empty cells and column order survive (`Total,,23000`). Thick dark bands/images are rejected (line thickness <= 6 px). Pages without ruled grids keep the baseline/gap text heuristic; pages with a detected grid use only the grid (no duplicated text rows). Output feeds CSV, XLSX and Word tables.
- e2e: `f41-ruled-tables.spec.ts` builds a line-ruled table with pdf-lib (including an empty middle cell and a paragraph above the table) and asserts the exact CSV rows. Suite now 199 tests, all pass.
- pdfcpu WASM spike: official `pdfcpu_0.16.4_Js_wasm` archive downloaded (6.8 MB xz) -> `pdfcpu.wasm` is 32.5 MB and exports only `run/resume/getsp/mem` (plain Go main); no `wasm_exec.js`/fs shim ships with it. Integration would need a custom Go wasm runtime + in-memory FS wrapper for marginal gains over qpdf + pdf-lib, so it is documented as deferred in `engine-registry.md`.
- README, features.csv, engine-registry, sw cache v13, docs/app rebuilt.

## Round 17 - Lanczos downscale in image compression (2026-12-30)

- `@jsquash/resize` 2.1 (Lanczos3 WASM, 34 KB, added to optimizeDeps.exclude) now downscales large embedded JPEGs in `imageOptimize.ts` before MozJPEG encoding, with a canvas high-quality fallback; full-resolution pixels are decoded once and resized from the original.
- Target-size image ladder now pairs quality and max edge: (82%, 2200 px) → (74%, 2000) → (66%, 1700) → (58%, 1400) → (52%, 1150), still ahead of any page rasterization so the text layer survives.
- e2e: `f39-mozjpeg-compress.spec.ts` gains F39-E2: a 2600x1800 noise photo is compressed and its embedded image dict is verified at <= 2200 px; F39-H1/E1 still pass. Suite now 200 tests, all pass.
- README, features.csv, engine-registry (Lanczos in integrated engines; candidate list trimmed to OpenCV.js), sw cache v14, docs/app rebuilt.
