# Deploy checklist: pdfkan

Date: 2026-12-23  Commit: `02c15f8`  Go from user: **not yet**

## Preflight (all must pass)

- [x] e2e suite green: **83 passed / 83**
- [x] no open S1 or S2 bugs (`bugs.md`: none open)
- [ ] parity: all must-haves done (**24/27**), feature score **83.8** - **BLOCKER**
      Protect PDF and Unlock PDF are stubs; Repair is partial.
- [x] rebrand sweep clean (`sweep.py` exit 0: "Clean.")
- [x] store listing passes (`listing.py`: 0 errors, 0 warnings)
- [x] production build passes (`vite build`, 6.97s)
- [ ] privacy policy and terms live - **BLOCKER**, not written yet
- [x] account deletion - not applicable: there are no accounts by design
- [ ] favicon, titles, OG image, emails, app icon are yours - **PARTIAL**:
      favicon + title yes; OG image missing; app icon is SVG only (no 1024 PNG);
      no emails exist yet

**Result: deploy stopped.** Three preflight items fail. Per the deploy rules
nothing goes live until they pass.

## Production (blocked until preflight passes; the user does the account steps)

- [ ] separate production Postgres (Supabase or Neon), backups on - **user**
- [ ] env vars in the host: `DATABASE_URL`, `STRIPE_SECRET_KEY`,
      `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `LICENSE_PRIVATE_KEY`
- [ ] Stripe live: products `pdfkan Pro` ($14 once) and `pdfkan Supporter` ($5),
      webhook endpoint + signing secret, one real purchase refunded - **user**
- [ ] OAuth - none (no accounts)
- [ ] email sending domain verified with Resend - **user**

## Domain (blocked; records ready to set once the domain is bought)

- [ ] A @ -> the host's apex IP (Vercel shows it in domain settings)
- [ ] CNAME www -> `cname.vercel-dns.com`
- [ ] SPF (TXT), DKIM (CNAME/TXT) and DMARC (`v=DMARC1; p=none; ...`) for Resend
- [ ] canonical host: apex, with www redirecting to it (proposal)
- [ ] HTTPS valid (automatic on Vercel)

## Watch (blocked)

- [ ] error tracking (opt-in, PII-stripped)
- [ ] uptime check on the landing page
- [ ] analytics (cookieless on the marketing page only)
- [ ] core flow done on the live site, desktop and phone

## What must happen before a go

1. Close the must-have gap: Protect + Unlock engine, Repair depth (or rescope with the user's written agreement).
2. Write and host the privacy policy and terms (they list Stripe and Resend as processors, and say no document ever leaves the device).
3. Add the OG image and a 1024px app icon.
4. Then: the user's go, then the Production / Domain / Watch steps above.
