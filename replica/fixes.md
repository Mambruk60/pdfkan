# Fixes: what PaperKnife's users hate, and what pdfkan does about it

Sample: **67 rows from 2 sources** (66 GitHub issues via the public API, 1 MakeUseOf review). No star ratings exist on these sources, so nothing is weighted by stars; the ranker treats them equally and marks most themes thin. Hacker News has no mention of the app and no Reddit thread was found - not invented. Treat this as a direction, not a ranking.

Raw: `replica/reviews.csv` (verbatim, linked) · ranked: `replica/feedback.md`.

## 1. What they hate

1. **OCR that does not work** - 10 reviews, 2 sources.
   "DEEP OCR function does not work." (https://github.com/potatameister/PaperKnife/issues/2)
   "Error when use PDF to Text . Deep OCR" (https://github.com/potatameister/PaperKnife/issues/44, open)
2. **Compression disappoints, and there is no target size** - 9 reviews, 2 sources.
   "Unable to save compressed pdf" (https://github.com/potatameister/PaperKnife/issues/27, open)
   "[Feature Request] Compress PDF to a target file size (for e-filing)" (https://github.com/potatameister/PaperKnife/issues/73, open)
3. **Android install and trust friction** - 15 reviews, 2 sources.
   "Play Store scam app?" (https://github.com/potatameister/PaperKnife/issues/41, open)
   "App failed to install" (https://github.com/potatameister/PaperKnife/issues/33)
4. **Merge/split bugs** - 9 reviews, 1 source.
   "Pdf Merge and split feature not working" (https://github.com/potatameister/PaperKnife/issues/51, open)
5. **Clunky UI details** - 8 reviews, 1 source.
   "[Bug] Buttons and inputs overflow the tool panel on narrow widths" (https://github.com/potatameister/PaperKnife/issues/56)
   "Home screen 'Core Tools' button description misspelled" (https://github.com/potatameister/PaperKnife/issues/39)
6. **Locked/encrypted file handling** - 5 reviews, 1 source (largely rebuilt in v1.1.0, per the changelog).
7. **Signature limited to page one, no reuse** - 5 reviews, 1 source. Both fixed in v1.1.0 (#42, #54) - do not rebuild as a "fix"; pdfkan already places on any page and reuses saved signatures.
8. **No viewer zoom** - 5 reviews, 1 source (#9, zoom shipped in v1.1.0).

Note on the ranker's #1 "Privacy and offline processing" theme: read by hand, those rows are mostly praise or privacy concerns in discussion, not complaints. The "Price, ads and paywalls" theme is noise (the word "free" in praise); there are no real pricing complaints in this sample.

## 2. What is missing (asked for by name)

- Compress to a target size (#73) · print (#72) · stamps (#71) · QR scan/generate (#68)
- Fill PDF forms (#77) · edit text inside a PDF (#69, #62, #24, #15) · remove watermarks (#49)
- Document scanner with auto-crop and enhancement (#80) · ID-card scan mode (#74) · scan cleanup (#78)
- Document library with folders (#70) · full-text search across documents (#75)
- Export to Word/Excel/PowerPoint (#76) · offline AI assistant (#79 - only acceptable if it runs locally)
- Crop tool (#29) · Linux desktop build (#19)

## 3. What is unsolved (whole jobs the app ignores)

- **Editing the document**, not just transforming the file: text edits, form filling, stamps. Users keep asking for it in different words (#69, #77, #62, #24).
- **Capture to archive**: scan, clean, OCR, organize, search. Today it is a bag of one-shot tools (#80, #70, #75).
- **Trustworthy distribution**: a scam lookalike on the Play Store confuses users about which app is real (#41).
- (No collaboration or team demand appears in this sample - do not invent it.)

## 4. Fix plan (evidence x cost)

| # | fix | size | skill | evidence |
| --- | --- | --- | --- | --- |
| 1 | Compress to a target file size (binary-search the tiers until under the target) | M | replica-build | #73 open + the compression cluster (9 reviews, 2 sources) |
| 2 | Install and trust surface: a clear official page, verified release links, signed builds, planned store listing | S | replica-launch / replica-deploy | #41, #33 + the platform cluster (15, 2) |
| 3 | Make OCR real and dependable: local engine, scanned-page detection, named errors | L | replica-build | #44, #2, #24 + the OCR cluster (10, 2) |
| 4 | Crop tool inside the existing page editor | S | replica-build | #29 open |
| 5 | Full-text search over saved history | M | replica-build | #75 open |
| 6 | Print a PDF straight from the app | S | replica-build | #72 open |
| 7 | Fill PDF form fields | L | replica-build | #77 open |

## 5. The angle

**Option A (recommended).**
For phone-first professionals who handle sensitive PDFs (IDs, bills, contracts) and hate uploading them to random converter websites,
**pdfkan does the everyday PDF chores entirely offline - and hits a target file size, which free web converters cannot**.
Evidence: the privacy discussion (17 reviews), the compression cluster (9 reviews, 2 sources), #73.

**Option B.** For Android users tired of bloated PDF apps that need the internet: pdfkan is a light, account-free toolbox.
Evidence: the platform cluster (15 reviews, 2 sources), #33, #41.

**Option C (roadmap, not current).** For anyone drowning in scans: pdfkan captures, cleans, OCRs and organizes documents in one offline library.
Evidence: OCR cluster (10, 2), #80, #70, #75 - this needs the scanner and library first.

Recommendation: **A**. It is the closest to what pdfkan does today and to the strongest two-source evidence; B becomes the store-listing hook, C the roadmap.
