# Pricing: pdfkan

## The market, as read on 2026-12-23

| product | model | price | source |
| --- | --- | --- | --- |
| PaperKnife | free, open source | $0 | https://github.com/potatameister/PaperKnife |
| PaperKnife+ | free, open source | $0 | https://f-droid.org/packages/com.paperknifeplus.app/ |
| PDFCan | freemium subscription | $7.99/week, $29.99/year, $49.99 lifetime | https://apps.apple.com/us/app/merge-compress-pdfcan/id6761477503 |
| pdfkan (proposed) | free + one-time Pro | $0 / $14 once | this document |

Prices change; the date matters.

## What reviewers said about price

In the 67-row sample (`feedback.md`) there were **no genuine price complaints** about PaperKnife - it is free, and the ranker's "Price, ads and paywalls" theme was noise (the word "free" in praise). Nothing is invented here: the competitive table above is the evidence that subscription-style PDF apps exist, not a claim about how users feel.

## The model

- **Free tier, permanently useful.** Every tool works for free. The privacy promise is not a paid feature.
- **Pro, one-time.** No subscription - the category's fatigue is the opening, and a one-time price is the simplest honest answer.
- **Monthly/annual?** No. One-time only. This avoids renewal emails and cancel flows entirely.

## Tiers (two, named by who they are for)

| tier | who it is for | price | what |
| --- | --- | --- | --- |
| Free | everyone | $0 | all tools, unlimited processing, 10-file history, 1 saved signature |
| Pro | people who live in PDFs | $14 once | unlimited history and signatures, auto-download, early access to new tools, priority support |

No third tier. No per-seat pricing - there are no seats.

## Billing complaints, fixed in the product from day one

- One-click refund path documented on the support page (Stripe dashboard handles it).
- No auto-renewal exists, so no surprise renewals.
- Pro is a license key, verified offline; a receipt email states exactly what was bought.

## Stripe products to create (the user does this)

1. `pdfkan Pro` - one-time price, $14.00 USD (add regional price tiers in Stripe).
2. `pdfkan Supporter` - optional $5.00 tip, no features attached.

Both use Stripe Payment Links; the license is delivered by email from the webhook (`architecture.md`).
