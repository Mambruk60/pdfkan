# Bugs: pdfkan

Format per `bug-report.md`. Only reproduced bugs are listed.

### BUG-001: an invalid page range is silently ignored

- Severity: S3
- Flow / case: F05 / F05-E2
- Screen: S03
- Build: 2nd commit  Browser / device: Chrome 161, 1280px

Steps
1. Open Split PDF and select a 3-page PDF.
2. Type `abc` in Range selection.
3. Tap Apply.

Expected: a visible hint that the range is not valid.
Actual: nothing happens - no message, no selection change.
Evidence: failing test `e2e/f05-split.spec.ts` F05-E2 before the fix.
Suspected cause: `parseRange` returned null and the caller ignored it.
Status: fixed - Apply now shows "That range is not valid. Use pages like 1, 3-5." and the test passes.

### BUG-002: a scanned PDF produces a useless .txt instead of an error

- Severity: S3
- Flow / case: F08 / F08-N1
- Screen: S17
- Build: 2nd commit  Browser / device: Chrome 161, 1280px

Steps
1. Create an image-only PDF (Image to PDF from a PNG).
2. Open PDF to Text, load it, tap Extract text.

Expected: a named error like "No text layer found".
Actual: a result .txt containing only page markers (`--- page 1 ---`).
Evidence: failing test `e2e/f08-pdf-to-text.spec.ts` F08-N1 before the fix.
Suspected cause: the guard checked `out.trim()`, and the page markers are never empty.
Status: fixed - the guard strips page markers first; the test passes.

### BUG-003: unreadable PDFs silently disappear in Merge

- Severity: S3
- Flow / case: F01 / F01-N1
- Screen: S02
- Build: 2nd commit  Browser / device: Chrome 161, 1280px

Steps
1. Open Merge PDF.
2. Select a valid PDF and a file that is not a readable PDF.

Expected: the bad file is named in an error message.
Actual: only the valid file appears; nothing explains the drop.
Evidence: manual pass (the E2E F01-E7 case shows the same silent drop for a PNG).
Suspected cause: the `catch` in `add()` skips the file without a toast.
Status: fixed - skipped files are now named in an error toast.

### BUG-004: the bottom action stays after a result

- Severity: S4
- Flow / case: F01 / F01-H1
- Screen: S02
- Build: 2nd commit  Browser / device: Chrome 161, 1280px

Steps
1. Merge two PDFs.

Expected: the action bar gives way to the result actions.
Actual: the fixed "Merge PDFs" button stays under the result card.
Evidence: screenshot `replica/clone-screens/S02.png`.
Status: fixed - the bottom action is hidden while a result is shown.

## To check (not reproduced)

- Unlock: verified by `e2e/f03-protect.spec.ts` F04-H1 (correct password unlocks), F04-N1 (wrong password named), F04-E2 (action enables after typing).
- PWA install and offline boot: verified by `e2e/pwa-offline.spec.ts` (production precache service worker + offline reload).
- IndexedDB quota: guarded in `src/lib/storage.ts` - named quota errors before library saves, oldest-first trim retry for history, quota-tolerant text indexing; verified by `e2e/f42-scanner.spec.ts` F42-H7.
