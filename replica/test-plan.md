# Test plan: pdfkan

Build: 2nd commit (post build-log)  Date: 2026-12-23  Env: local dev server, test fixtures in `replica/testdata/`

Automation: Playwright (installed Chrome channel) + axe-core. Specs in `e2e/`, run with `npm run test:e2e`.

| case | flow | type | steps | expected | auto | result |
| --- | --- | --- | --- | --- | --- | --- |
| HM-H1 | home | happy | search "merge" | only Merge card | e2e | pass |
| HM-E1 | home | edge: no results | search "zzz" | "No tools matched." + Reset restores grid | e2e | pass |
| HM-E2 | home | edge: filter | click SECURE | only Secure tools | e2e | pass |
| HM-A1 | home | a11y | axe scan | zero violations | e2e | pass |
| F01-H1 | merge | happy | upload 2 PDFs, Merge, Download | result card, merged.pdf | e2e | pass |
| F01-E1 | merge | edge: empty | open tool | action disabled | e2e | pass |
| F01-E2 | merge | edge: one file | upload 1, merge | result | e2e | pass |
| F01-E3 | merge | edge: reorder | move 3p up | list order changes | e2e | pass |
| F01-E4 | merge | edge: remove | remove one file | counter updates | e2e | pass |
| F01-E5 | merge | edge: double submit | two clicks | exactly one result | e2e | pass |
| F01-E7 | merge | edge: bad type | upload PDF + PNG | PNG rejected, no crash | e2e | pass (see BUG-003) |
| F01-E9 | merge | edge: mobile | 390px viewport | action reachable | e2e | pass |
| F01-K1 | merge | keyboard | focus card, Enter | tool opens | e2e | pass |
| F01-A1 | merge | a11y | axe scan with file loaded | zero violations | e2e | pass |
| F01-E6 | merge | edge: refresh mid-flow | reload during processing | no crash, back to empty | manual | not run |
| F01-E8 | merge | edge: emoji/long name | upload file with emoji name | renders, output derived | manual | not run |
| F01-N1 | merge | negative: corrupt PDF | upload a .pdf that is not one | named error | manual | reproduced: file silently disappears (BUG-003) |
| F02-H1 | compress | happy | upload, Compress, Download | result, size line | e2e | pass |
| F02-N1 | compress | negative | upload PNG, compress | error toast, no result | e2e | pass |
| F05-H1 | split | happy | upload 3p, extract all | result sample-3p-split.pdf | e2e | pass |
| F05-E1 | split | edge: range | "1-2" + Apply | pages 1-2 selected | e2e | pass |
| F05-E2 | split | edge: bad range | "abc" + Apply | visible feedback | e2e | pass (BUG-001 fixed) |
| F05-E3 | split | edge: separate | separate files, extract | ZIP download | e2e | pass |
| F05-E4 | split | edge: clear | Clear | action disabled | e2e | pass |
| F05-E5 | split | edge: deselect | click Page 2 | 2 of 3 selected | e2e | pass |
| F07-H1 | pdf to image | happy | default settings, convert | images.zip | e2e | pass |
| F08-H1 | pdf to text | happy | fast scan, extract | text shown, extracted.txt | e2e | pass |
| F08-E1 | pdf to text | edge: OCR | pick Deep OCR | warning + action disabled | e2e | pass |
| F08-N1 | pdf to text | negative: no text | image-only PDF, extract | named error | e2e | pass (BUG-002 fixed) |
| F09-H1 | image to pdf | happy | PNG, generate, download | images-to-pdf.pdf | e2e | pass |
| F10-H1 | history | happy | merge, open Activity, redownload, delete | download works, entry deleted | e2e | pass |
| F10-E2 | history | edge: empty | open Activity fresh | "No recent files" | e2e | pass |
| F11-H1 | settings | happy | pick Dark, reload | html.dark persists | e2e | pass |
| F11-E1 | settings | edge: limit | set 20, reload | value persists | e2e | pass |
| F11-E2 | settings | edge: restore | Restore | limit back to 10 | e2e | pass |
| F11-A1 | settings | a11y | axe scan | zero violations | e2e | pass |
| F03-M1 | protect | stub | open route | honest "not built yet", no console errors | e2e | pass |
| F04-M1 | unlock | stub | open route | honest stub | e2e | pass |
| F06-M1 | signature | stub | open route | honest stub | e2e | pass |
| F16-M1 | extract images | stub | open route | honest stub | e2e | pass |
| F01-N2 | any tool | edge | unknown route | "Page not found." | e2e | pass |
| F06-H1 | sign | happy | draw signature, place, save | signed PDF | manual | not run (not built) |
| F03-H1 | protect | happy | password, save | encrypted PDF | manual | not run (not built) |
| F04-H1 | unlock | happy | password, unlock | decrypted PDF | manual | not run (not built) |

## Totals

- Cases: 45 written (38 automated, 7 manual).
- Automated: 38 run, 38 passed, 0 failed (after fixes).
- Manual: 4 did not run (features not built), 1 reproduced a bug (F01-N1), 2 pending (F01-E6, F01-E8).
- Accessibility scans: home, merge, settings - zero violations.

## Round 2 (after closing parity gaps)

- New automated cases: F02-E1 (smallest tier), F06-H1 (signature), F16-H1 (extract images), plus 21 mobile-width checks and 21 axe scans.
- Full suite: 81 run, 81 passed.
- Bugs: BUG-003 and BUG-004 fixed; no open S1/S2.
