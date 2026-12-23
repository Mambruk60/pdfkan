# Launch plan: pdfkan

## Before launch

- [ ] Waitlist on the landing page (`#/welcome`) - email only, stored with Resend audiences. No tracking pixels.
- [ ] Beta list: 20 testers from FOSS Android communities (r/androidapps, r/FOSSAndroid, r/opensource, the F-Droid forum), Play internal testing track, APK from a signed GitHub release.
- [ ] Analytics: none inside the app (it is the promise). Cookieless Plausible on the marketing page only; error tracking is opt-in and stripped of PII (`sendDefaultPii: false`).
- [ ] Resolve the pdfkan vs PDFCan name question before spending on the trademark (`brand.md`).
- [ ] Real screenshots at store sizes, privacy policy and support URLs, data safety form, content rating - from the actual build.

## Where the users are (from the research, honestly)

The 67-row sample came from the original's GitHub issues; Hacker News and Reddit had no threads about the app. So there is no proven community to target - we go where people who hate uploading PDFs gather generally: r/androidapps, r/FOSSAndroid, r/opensource, F-Droid forum, and HN.

## The launch post

- **Show HN**: "Show HN: pdfkan - offline PDF toolbox, everything runs in your browser".
  Lead with the fix, not the feature list: no uploads, works offline, and compression that never hands back a bigger file.
- **Product Hunt**: same angle; the first line is "Your PDFs never leave your phone."
- Do not name the original app in the post, the listing or the ads.

## The first 10 users, by hand

1. Friends and family who handle bills, contracts or IDs on their phone - install it for them, watch them use it.
2. One F-Droid forum regular.
3. One Android developer who reviews PDF apps.
4. A small-office worker (accountant, clinic admin) found through the user's own network.
5. Ask each: what did you use before, what stopped you, what is missing? Log it in a new `replica/feedback-round3.md`.

## Week one checklist

- [ ] Ship the signed APK and the PWA.
- [ ] Publish the landing page and the store listings.
- [ ] Monitor Play Console reviews daily; reply to every one.
- [ ] Collect the first bug reports into `bugs.md` and fix S1/S2 immediately.
- [ ] Decide Pro's go-live after the first 100 installs (Stripe products from `pricing.md`).
