# Brand: pdfkan

## Name

**pdfkan** - chosen by the owner and kept as instructed. Lowercase wordmark, green accent dot.

| check | result |
| --- | --- |
| US trademark (class 9, 42) | to run - tmsearch.uspto.gov |
| EU trademark | to run - euipo.europa.eu / TMview |
| Canada | to run - ISED trademark database |
| global | to run - WIPO Global Brand Database |
| domain | to run - registrar search (whois may not exist on this machine) |
| App Store / Play | to run the exact-name search |
| handles (X, Instagram, TikTok, GitHub) | to run |
| the web | **run 2026-12-23: found PDFCan** - pdfcan.com and an App Store app "Pdfcan" (Merge & Compress), a PDF toolkit. One letter apart, same category. |

**Risk to settle before spending money:** pdfkan vs PDFCan is exactly the "confusingly similar in the same category" case. Options: add a distinctive qualifier to the wordmark, or pick a name with more distance. A lawyer should check it. The build continues either way.

## Palette

Already applied in `replica/design/tokens.json` and `src/styles/tokens.css`.

- Light (default): white `#ffffff`, surface `#f5f8f6`, accent (buttons) `#b9f1cf` with on-accent `#0a2e1b`, accent-strong (links/icons) `#117a42`, text `#101613`.
- Dark: near-black green `#0a0f0c`, surface `#111814`, accent `#a5e8c1`, on-accent `#06210f`.
- The original's family is a hot pink-red on near-black (approx `#f43f5e` / `#09090b`, measured from screenshots); ours is a light-green family - no shared hue.
- Contrast: `contrast.py` on the token file - 25 pairs, 0 failing AA.

## Logo brief

- Idea: a single sheet of paper with one clean fold; the fold doubles as the stem of a lowercase "k". "kan" reads as a document being cut down to size.
- Mark type: symbol + wordmark (`pdfkan`, lowercase, Space Grotesk 600, green dot after the word).
- Must work at 16px (favicon) and as a 1024px app icon.
- Deliverables: SVG, app icon 1024x1024 (no transparency for iOS), favicon set, social image 1200x630.
- Must not resemble the original's mark: no arrow/paper-plane shape, no pink-on-black pair, no diagonal flying-paper silhouette. Put the original's logo next to drafts and check.

## Voice

**Direct, warm, plain.** Not blunt (no shouting), not chatty (no jokes in error messages), not corporate (no "leverage").

Do:
- Name the thing and the next step: "That range is not valid. Use pages like 1, 3-5."
- Admit limits: "Not built yet", "Text stops being selectable."
- Use the file's own name when something fails.
- Short sentences, no exclamation marks.
- Say where data lives when it matters.

Don't:
- Promise speed or magic ("blazing fast", "AI-powered").
- Blame the user ("invalid input!").
- Use "Oops" or emoji in system messages.
- Hide that processing is local.
- Echo the original's lines.

The 10 most-seen strings (current):

1. Home headline: "Stop Upload kam pu privacy" (the owner's chosen line, kept verbatim)
2. Home sub: "Every tool runs on your device. No uploads, no account, no tracking."
3. Primary action: "Merge PDFs" / "Extract 3 pages" (count-aware)
4. Dropzone: "Select PDF files - Tap to browse or drop them here"
5. Success toast: "<filename> is ready"
6. Result banner: "Ready to save"
7. Error: "Not a readable PDF: <file names>"
8. Settings intro: "Everything is stored on this device only."
9. Activity empty: "No recent files"
10. Not found: "Page not found."

## Sweep

`python sweep.py . --config replica/brand.json` -> **Clean.** The reference APK was moved to `replica/apk/` (planning folder) and `*.apk` is git-ignored, so the shipped tree holds no trace of the original.
