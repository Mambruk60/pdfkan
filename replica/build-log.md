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
