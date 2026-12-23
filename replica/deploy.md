# Deploy checklist: pdfkan

Date: 2026-12-23  Commit: working tree on top of `3e579e1`  Go from user: **not yet**

## Preflight (all must pass)

- [x] e2e suite green: **86 passed / 86**
- [x] no open S1 or S2 bugs (`bugs.md`: none open)
- [x] parity: all must-haves done (**27/27**), feature score **90.5**
- [x] rebrand sweep clean (`sweep.py`: "Clean.")
- [x] store listing passes (`listing.py`: 0 errors, 0 warnings)
- [x] production build passes (`vite build`, 7.82s)
- [ ] privacy policy and terms **live** - the pages exist at `#/privacy` and `#/terms` and go live with the deploy; the terms page carries a visible pre-release note (operator identity, contact and jurisdiction must be filled by the owner)
- [x] account deletion - not applicable, there are no accounts
- [x] favicon, titles, OG image and app icon are ours (generated from the tokens). Emails: none exist yet - commerce emails arrive later with Resend.

Preflight is green except "live" (which only the deploy itself can satisfy) and the legal identity fields, which only the owner can decide.

## Production (the user does the account steps)

- [ ] separate production Postgres (Supabase or Neon), backups on
- [ ] env vars in the host: `DATABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `LICENSE_PRIVATE_KEY`
- [ ] Stripe live mode: `pdfkan Pro` ($14 once) and `pdfkan Supporter` ($5), webhook endpoint + signing secret, one real purchase refunded
- [ ] OAuth - none (no accounts)
- [ ] email sending domain verified with Resend

## Domain (the user buys it)

- [ ] A @ -> the host's apex IP (Vercel shows it in domain settings)
- [ ] CNAME www -> `cname.vercel-dns.com`
- [ ] SPF (TXT), DKIM (CNAME/TXT) and DMARC (`v=DMARC1; p=none; ...`) for Resend
- [ ] canonical host: apex, www redirects to it
- [ ] HTTPS valid (automatic on Vercel)

## Watch

- [ ] error tracking (opt-in, PII-stripped)
- [ ] uptime check on the landing page
- [ ] analytics (cookieless on the marketing page only)
- [ ] core flow done on the live site, desktop and phone

## Before asking for the go

1. Decide the legal identity details for the terms page (owner can do it or dictate them).
2. Buy the domain and create the host account (user).
3. Optional but recommended: verify PWA install + offline boot once hosted.
