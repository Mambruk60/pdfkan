# Recon map: PaperKnife v1.1.0 (Android APK / web PWA)

Scope: the core loop across all 17 PDF tools, plus Activity/history and Settings.
For: a commercial product (the clone is sold under its own brand).
Date: 2026-12-23

Package: `com.paperknife.app` · version 1.1.0 (10100) · min Android 7.0 · AGPL-3.0-or-later · React + TypeScript + Vite web app wrapped in Capacitor for Android.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | GitHub repo + release notes (v1.1.0 changelog) | https://github.com/potatameister/PaperKnife | feature list, fixes, platform notes; public docs only, no source read |
| 2 | Live web app (same codebase as the APK web layer) | https://potatameister.github.io/PaperKnife/ | walked live in the browser; screenshots in `screens/` |
| 3 | IzzyOnDroid listing | https://android.izzysoft.de/repo/apk/com.paperknife.app | store description, AppID, version, license |
| 4 | F-Droid listing of the sibling PaperKnife+ | https://f-droid.org/packages/com.paperknifeplus.app/ | the native Kotlin rewrite; shows the product's direction |
| 5 | Open Source Play Store listing | https://www.opensourceplaystore.com/app/paperknife/ | pitch, screenshot |
| 6 | MakeUseOf review | https://www.makeuseof.com/ditch-sketchy-online-pdf-converters-for-this-free-offline-android-app/ | third-party walkthrough, setup notes |
| 7 | The APK itself | `paperknife-v1.1.0.apk` (local, user-provided) | metadata only; not decompiled, per clean-room rules |

## Core loop

Pick a PDF tool, drop your file(s), set options, process locally, then preview/share/download the result — with every result kept in Activity history for later re-download. Nothing ever leaves the device.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Home / All Tools | `#/` | tool dashboard | hero, search box, category pills (ALL/EDIT/SECURE/CONVERT/OPTIMIZE), "17 MODULES ACTIVE", tool-card grid, Activity sidebar, footer | full list, filtered by category, search hit, no results ("No tools matched." + RESET DASHBOARD) |
| S02 | Merge PDF | `#/merge` | combine several PDFs | dropzone; file cards (thumbnail, name, size, pages, rotate, remove, drag handle); "2 FILES • 5 PAGES" counter; ADD MORE FILES; output filename; MERGE PDFS | empty, filled, success toast, result card (success banner, filename, Preview/Share/Download, START NEW SESSION) |
| S03 | Split PDF | `#/split` | extract pages | selectable page-thumbnail grid, SELECT ALL/CLEAR, split mode (ONE DOCUMENT / SEPARATE FILES), output name, range field (`e.g. 1, 3-5`) + APPLY, "SELECTED 3 PAGES", EXTRACT n PAGES | empty, filled |
| S04 | Protect PDF | `#/protect` | add a password | file card; NEW PASSWORD; CONFIRM PASSWORD; output filename; "cannot recover forgotten passwords" warning; CLOSE FILE; ENCRYPT & SAVE (disabled until passwords match) | empty, filled, result ("Encrypted Successfully") |
| S05 | Compress PDF | `#/compress` | shrink file size | file card; COMPRESSION STRATEGY segments HIGH QUALITY/STANDARD/SMALLEST; STRATEGY DETAILS panel with expected reduction (10–60% for Standard); COMPRESS PDF | empty, filled |
| S06 | Unlock PDF | `#/unlock` | remove a password | file card with "ENCRYPTED DOCUMENT" badge; MASTER PASSWORD; output filename; UNLOCK PDF | empty, locked file loaded, password typed (button observed disabled) |
| S07 | Rotate PDF | `#/rotate-pdf` | fix orientation | dropzone; page grid after load (tap page to rotate 90°) | empty |
| S08 | Rearrange PDF | `#/rearrange-pdf` | reorder pages | dropzone; draggable page grid after load | empty |
| S09 | Page Numbers | `#/page-numbers` | number pages | dropzone; numbering options after load | empty |
| S10 | Watermark | `#/watermark` | text overlay | dropzone; watermark options after load | empty |
| S11 | Metadata Editor | `#/metadata` | edit/wipe properties | dropzone; metadata form after load | empty |
| S12 | Signature | `#/signature` | sign a PDF | "Select PDF" dropzone (no hint line); then UPLOAD SIGNATURE, SIGNATURE panel with DRAW/UPLOAD tabs, page navigation (Previous/Next, "PAGE 1 OF 2"), page preview, output filename, CLOSE FILE, SIGN & SAVE (disabled until placed) | empty, filled |
| S13 | PDF to Grayscale | `#/grayscale` | desaturate | dropzone | empty |
| S14 | PDF to Image | `#/pdf-to-image` | export pages as images | file card; QUALITY (DPI) 72/150/300; SAVE AS SINGLE ZIP/SEPARATE FILES; IMAGE FORMAT JPG/PNG; output name; CONVERT TO IMAGES | empty, filled |
| S15 | Image to PDF | `#/image-to-pdf` | images → PDF | "1 IMAGES" counter, CLEAR, image cards, Add More, FILENAME, GENERATE PDF | empty, filled |
| S16 | Extract Images | `#/extract-images` | pull embedded images | dropzone | empty |
| S17 | PDF to Text | `#/pdf-to-text` | text/OCR | file card; FAST SCAN / DEEP OCR segments; "SELECT MODE AND TAP EXTRACT"; output filename; EXTRACT TEXT | empty, filled |
| S18 | Repair PDF | `#/repair` | rebuild broken PDFs | dropzone; "TECHNICAL PROTOCOL" explainer (rebuilds xref and structure) | empty |
| S19 | About | `#/about` | what/why | hero, BROWSE TOOLS, SUPPORT, "V1.1.0 • WORKS OFFLINE • AGPL V3", capability quick links, How it works (3 steps), privacy pillars, open-source credits (PDF-LIB, PDF.JS, Tesseract.JS…), footer | static |
| S20 | Settings | `#/settings` | configuration | APPEARANCE LIGHT/DARK/SYSTEM; Haptic Feedback; Auto-Download; DEFAULT AUTHOR; Auto-Wipe History; History Limit (5/10/20/50/Unlimited); support links; DANGER ZONE (Restore Defaults, Erase All Data) | static |
| S21 | Hall of Fame | `#/thanks` | supporters | "ACKNOWLEDGMENTS / The Supporters.", SUPPORT PAPERKNIFE / SOURCE CODE links, grid of supporter names | static |
| S22 | Activity / History | clock icon overlay (right sidebar) | recent results | entry: file name, tool tag (e.g. MERGE), time, Redownload; panel close | empty ("NO RECENT FILES"), with entry |
| S23 | All Tools menu | ALL TOOLS dropdown | quick navigation | grouped tool list (EDIT / SECURE / CONVERT / OPTIMIZE…) with descriptions | open |
| S24 | Tool switcher | header pill dropdown in any tool | switch tool | same grouped list | open |

Notes on states: every tool screen shares one shell (header with back arrow, tool-switcher pill, ABOUT, theme toggle, history clock; title + description; dashed dropzone; fixed bottom action button). Filled states were captured for S02, S03, S04, S05, S06, S12, S14, S15, S17; the others were only seen empty, and their post-load options are documented in release notes.

## Flows

```
F01 Merge PDFs
    S01 -> S02 -> (system file picker) -> S02 filled -> MERGE PDFS -> result card -> Download -> S22 history entry
    happy path clicks: 4 (open tool, merge, download; the picker is an OS dialog)
    edge: locked input (per-file unlock spinner + badge), extra files, remove/reorder files, empty list

F02 Compress
    S01 -> S05 -> pick file -> choose strategy -> COMPRESS PDF -> result
    happy path clicks: 3
    edge: a file that cannot shrink ships unchanged instead of growing; locked files

F03 Protect
    S01 -> S04 -> pick file -> type + confirm password -> ENCRYPT & SAVE -> result -> download
    happy path clicks: 4
    edge: mismatched passwords keep the action disabled; password is unrecoverable

F04 Unlock
    S06 -> pick locked file -> type master password -> UNLOCK PDF -> result
    edge: wrong password names the file (release notes); Repair refuses locked files and points here

F05 Split
    S03 -> pick file -> toggle pages or type a range + APPLY -> pick mode -> EXTRACT n PAGES -> result (PDF or ZIP)
    happy path clicks: 4
    edge: zero pages selected, invalid range syntax

F06 Sign
    S12 -> pick file -> draw or upload signature -> position on page -> SIGN & SAVE
    edge: multi-page placement, reused saved signature, auto-crop

F07 PDF to Image
    S14 -> pick file -> DPI -> JPG/PNG -> single ZIP or separate files -> CONVERT TO IMAGES
    happy path clicks: 3 + option picks

F08 PDF to Text
    S17 -> pick file -> FAST SCAN or DEEP OCR -> EXTRACT TEXT -> text result (copy/download)
    edge: OCR unavailable in the lite build; scanned pages need DEEP OCR

F09 Image to PDF
    S15 -> add images (JPG/PNG/WebP) -> reorder -> GENERATE PDF

F10 History
    S22 -> Redownload (release notes also list open/share/delete)

F11 Settings
    S20 -> change theme / history limit / automation -> persisted locally
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Header bar | home, tool (back arrow) | sticky, light/dark | all |
| Tool card | category icon, title, description | default, hover | S01 |
| Category pill | ALL/EDIT/SECURE/CONVERT/OPTIMIZE | active, inactive | S01 |
| Search input | with icon | empty, with text, no results | S01 |
| Dropzone | with hint line, without | idle, drag-over (desktop) | all tools |
| File card | PDF thumbnail, encrypted badge | default, drag, per-file unlock | S02-S06, S14, S17 |
| Segmented control | 2-3 options | selected, unselected | S03, S05, S14, S17 |
| Primary action button | full width, fixed bottom | enabled, disabled, processing | all tools |
| Result card | success banner | Preview/Share/Download + START NEW SESSION | S02, S04 |
| Toast | success, error | auto-dismiss | global |
| Password field | masked | empty, typed | S04, S06 |
| Text input | filename, range | prefilled, edited | S02-S17 |
| Page thumbnail | selectable, rotatable, draggable | selected, unselected | S03, S07, S08, S12 |
| Activity sidebar | history list | empty, with entries | S22 |
| Toggle switch | on/off | S20 |
| Combobox | history limit | S20 |
| Footer | protocol/ecosystem link columns | S01, S19 |

## Inferred data model

```
Tool          id, slug, name, description, category, icon, route
              evidence: S01 cards, S23/S24 menus, routes #/merge… #/repair
              confidence: high

DocFile       name, bytes, pageCount, isEncrypted, thumbnail
              evidence: file cards with size + pages, ENCRYPTED DOCUMENT badge (S06), counters
              confidence: high

Result        toolId, outputName, mime, bytes, createdAt
              evidence: result cards, downloads, ZIP/PDF outputs
              confidence: high

HistoryEntry  id, fileName, toolId, createdAt, resultBytes
              evidence: S22 (file name, MERGE tag, time, Redownload), release notes "saved result bytes"
              confidence: high

Settings      theme, haptics, autoDownload, defaultAuthor, autoWipeHistory, historyLimit
              evidence: S20 controls
              confidence: high

Signature     id, image (PNG), createdAt
              evidence: S12 DRAW/UPLOAD tabs, release notes reuse library
              confidence: medium
```

Relationships: Tool 1-n Result · Result 1-1 HistoryEntry · Settings 1-1 Device · Signature 0-n placement on DocFile.

Local persistence: settings + history (including result bytes) in device storage; documents themselves stay in memory (About: "Files live in memory… closing the tab wipes them").

## Feature matrix

See `features.csv`. Must: 27, should: 12, could: 6, skip: 5.

## Out of scope (cannot or should not be cloned)

- **Brand and identity** — the PaperKnife name, logo, icons and marketing copy. The clone needs its own brand. (The original is AGPL-3.0, so also never copy its code or assets; rebuild clean-room.)
- **Sponsor/support payment links** and the support page — the original's funding network.
- **GitHub repository and issue tracker** — the original's infrastructure.
- **F-Droid / IzzyOnDroid distribution** — the original's channels.
- **Hall of Fame names** — community content of the original.
- **Third-party OCR engine** (Tesseract.js, Apache-2.0) is not the app's own IP and can be used under its license, but check trained-data licensing before commercial redistribution; the full APK bundles binaries F-Droid calls non-free.
- **Android system chrome** (SAF file picker, share sheet) is platform behavior you implement, not something cloned from the app.

## Size

Screens 24, flows 11, entities 6. Hard parts: a robust all-local PDF engine (merge/split/compress/encrypt/repair), page-level previews and visual page manipulation, the signature placement UX, OCR, and history that stores result bytes. Size: **L** (a quarter) for full parity; **M** for a core subset (Merge, Split, Compress, Protect, Unlock, PDF→Image, Image→PDF, History).

## Open questions / honesty notes

- Unlock's action button stayed disabled while typing the correct password in the web build; whether it enables after async validation is unverified.
- Activity history updated when the panel was reopened, not live in the sidebar.
- Filled states for Rotate, Rearrange, Page Numbers, Watermark, Metadata, Grayscale, Extract Images and Repair were not captured; their option panels are documented in release notes but not seen.
- Android-only behaviors (open PDFs from a file manager, back-button ordering, haptics) come from release notes and cannot be seen in the web app.
- The repo also ships PaperKnife+ (a native Kotlin rewrite, GPL-3.0); this recon targets the Capacitor build (com.paperknife.app) 1.1.0, as chosen.
