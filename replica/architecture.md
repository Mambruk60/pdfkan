# Architecture: pdfkan (a rebuild of PaperKnife's core features)

> pdfkan is the clone's own brand; nothing of the original's name or assets is used.

Local-first PDF toolbox: every document operation runs on the user's device. The only server is the commercial shell (marketing, checkout, license delivery) — it never sees a document.

## Stack

| layer | choice | why |
| --- | --- | --- |
| web app | Next.js (App Router) + TypeScript, statically exportable | one codebase for marketing, checkout and the tool UI; the tool UI is client components so the PWA build runs fully offline |
| mobile | Capacitor (Android first) wrapping the same PWA build | all the heavy engines are web/wasm, so one codebase ships to browser and APK; swap for Expo/Kotlin only if native-only features force it |
| document engine (client) | pdf-lib (edit/write), pdf.js (render/preview), tesseract.js (OCR), qpdf wasm on web + a native decrypt bridge on Android | proven open-source engines; keeps the zero-server promise |
| styling | Tailwind + design tokens from replica-design | one token source across web and mobile |
| database | Postgres on Supabase or Neon | only for purchases and license keys; documents never touch it |
| ORM | Drizzle | typed SQL, migrations in the repo |
| auth | none for users (no accounts, by design); admins use Stripe dashboard + DB console | accounts are the thing the original promises never to require |
| payments | Stripe Checkout, one-time license | fastest path to taking money; a merchant of record (Paddle/Lemon Squeezy) is the swap if global VAT handling matters |
| email | Resend | license delivery and receipts |
| jobs | none scheduled in v1; the Stripe webhook is the only background entry, plus an optional daily reconcile cron | the product has no server-side work to schedule |
| hosting | Vercel for web + commerce; APK via Play Store / GitHub release | commerce needs a server; the app itself does not |
| storage | none server-side; on-device IndexedDB holds history, settings, signatures | "your files never leave this device" is the product |

## Schema

Tables: 3 Postgres tables for commerce + 3 on-device stores (IndexedDB) for app data. Access rules: data-layer checks on the server (no end-user auth exists; only server routes with the service role touch Postgres; Supabase RLS enabled with no anon policies as defense in depth). On-device data is per-install, protected by the OS sandbox.

```sql
-- see replica/schema.sql for the full DDL with comments
-- commerce (server): purchases, license_keys, webhook_events
-- on-device (IndexedDB): history, settings, signatures
```

## API

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| GET / | marketing landing | public | – | HTML | – |
| GET /pricing | plans + buy button | public | – | HTML | – |
| POST /api/checkout | create a Stripe Checkout session for a SKU | public (rate-limited) | `{ sku }` | `{ url }` | commerce |
| POST /api/stripe/webhook | verify signature, record event, issue license, email it | Stripe only | Stripe event | 200 | commerce |
| GET /download | PWA / APK download links | public | – | HTML | – |
| GET /app/:tool | client-side tool screens (S01–S24) | public (local execution) | files via local picker | local Result | F01–F11 |

Native bridges (Capacitor plugins, not HTTP): file picker (SAF), share sheet, open-PDF intent, haptics.

Webhooks in: Stripe `checkout.session.completed`, `charge.refunded`. Webhooks out: none.
Jobs: optional daily reconcile (list recent Stripe sessions, upsert missing purchases) as a safety net for missed webhooks.

## The parts that bite

- idempotency: Stripe delivers events more than once; `webhook_events.provider_event_id` is unique and license issuance is an upsert keyed by `purchases.provider_session_id`.
- races: two webhook retries issuing two keys for one session → issue inside one transaction with a unique constraint on `purchases.provider_session_id`.
- file size / memory: mobile WebViews die on large PDFs; render page-by-page, process in a worker, cap history bytes, and handle IndexedDB quota errors with a "clear history" prompt.
- offline: the PWA must boot with no network; versioned service-worker cache, and no runtime call to the license server (offline verification instead).
- license verification: keys are signed payloads verified in-app with an embedded public key, so refunds/revocations can't be enforced offline — accept the short-term risk or re-check online when available.
- password handling: PDF passwords are used in memory only, never stored or logged; outputs of locked inputs are disclosed as unlocked in the result.
- OCR assets: tesseract engine + traineddata are ~30 MB, lazily loaded; check traineddata licenses before commercial redistribution (the original ships a lite build without them).
- platform file access: Android SAF `content://` URIs and share intents come from Capacitor plugins, not the web layer; test picker, share and open-intent paths on a real device.
- GDPR: collect the minimum (email + purchase record), support deletion on request; there is never document data to delete.
- PWA on iOS: no install prompt, storage can be evicted, so mobile-first means Android/Play first.
- PDF engine edge cases: encrypted, malformed or huge files → route through one shared "open document" pipeline with named errors, and let Repair handle rebuilds.

## Build order

1. **Vertical slice** (S01, S02, S22): Next.js shell with Tailwind tokens, Merge end to end, result + download, one history entry. Tables: on-device `history`. Routes: `GET /app/merge`, client merge action.
2. **Must-haves, by engine capability** (S02–S18, S20): first the core seven (Merge, Split, Compress, Protect, Unlock, PDF→Image, Image→PDF), then page editors (Rotate, Rearrange, Page Numbers, Watermark, Signature), then data tools (Metadata, Grayscale, Extract Images, PDF→Text fast scan, Repair), plus Settings and toasts. Tables: on-device `settings`, `signatures`.
3. **Should-haves**: Deep OCR, range apply, per-file unlock, signature reuse, PWA install, tool switcher, About, haptics, Android back handling, Capacitor wrapper (S12–S24).
4. **Commerce (sell as a product)**: marketing + pricing, Stripe checkout, webhook, license delivery and in-app offline check. Tables: `purchases`, `license_keys`, `webhook_events`. Routes: `/`, `/pricing`, `/api/checkout`, `/api/stripe/webhook`, `/download`.
5. **Fixes from replica-entrepreneur**, once it has run.
