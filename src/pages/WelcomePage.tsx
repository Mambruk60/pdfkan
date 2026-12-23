import {
  Check,
  FileSearch,
  Gauge,
  Lock,
  ScanText,
  ShieldCheck,
  ShieldQuestion,
  Smartphone,
} from "lucide-react";
import { Button } from "../components/ui";

function SectionTitle({ kicker, children }: { kicker: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <p className="font-mono text-[11px] uppercase tracking-[.12em] text-accent-strong">{kicker}</p>
      <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">{children}</h2>
    </div>
  );
}

const FEATURES = [
  ["Three compression strategies", "Keep text sharp, balanced, or smallest - and you never get back a file bigger than the one you gave it."],
  ["Entirely offline", "No account, no uploads, no ads, no trackers. Your files stay in this device's memory."],
  ["Visual page work", "Split, rotate and rearrange with page previews, plus a range picker."],
  ["Sign once, reuse", "Draw or upload a signature, keep it on your device, place it on any page."],
  ["Images in and out", "PDF pages to JPG/PNG (72-300 DPI), images to PDF, embedded images extracted."],
  ["Text out, metadata in check", "Extract the text layer, edit or wipe document metadata."],
  ["History you control", "Re-download results, delete entries, set a limit or auto-wipe."],
];

const FAQ = [
  ["Do I need an account?", "No. There is nothing to sign up for."],
  ["Are my files uploaded?", "No. Every tool runs on your device; closing the tab wipes the working files."],
  ["Can I import files from other PDF apps?", "Yes - any PDF, JPG, PNG or WebP your system can open."],
  ["Does it work offline?", "Yes, once installed as an app (PWA or APK)."],
  ["Is there a subscription?", "No. Pro is a one-time purchase when it ships."],
  ["What about OCR of scans?", "Not yet - fast scan reads the text layer. OCR is on the roadmap."],
];

export function WelcomePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16">
      {/* hero */}
      <section className="pb-14 pt-10 text-center sm:pt-16">
        <span className="rounded-pill border border-accent-strong/30 bg-accent-subtle px-3 py-1 text-[10px] font-semibold uppercase tracking-[.16em] text-accent-strong">
          Private PDF engine
        </span>
        <h1 className="mx-auto mt-4 max-w-2xl font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
          Your PDFs never leave your <span className="text-accent-strong">phone.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm text-muted sm:text-base">
          Merge, split, compress, sign and convert documents right where they are - no account, no
          upload, no waiting room.
        </p>
        <div className="mt-7 flex justify-center">
          <Button onClick={() => (window.location.hash = "/")}>Open pdfkan</Button>
        </div>
      </section>

      {/* problem */}
      <section className="border-t border-border py-12">
        <SectionTitle kicker="The problem">What usually goes wrong.</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            [<ScanText className="h-5 w-5" aria-hidden />, "Text extraction that fails", "A scanned document comes back empty or garbled, and nobody tells you why."],
            [<Gauge className="h-5 w-5" aria-hidden />, "Compression that barely shrinks", "The file still will not fit the upload limit, and the smallest button did nothing visible."],
            [<ShieldQuestion className="h-5 w-5" aria-hidden />, "Not knowing which app is real", "Lookalikes sit in the stores, so trusting the listing itself is a gamble."],
          ].map(([icon, title, body]) => (
            <div key={String(title)} className="rounded-lg border border-border bg-surface p-4">
              <span className="grid h-9 w-9 place-items-center rounded-md bg-accent-subtle text-accent-strong">{icon}</span>
              <h3 className="mt-3 text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section className="border-t border-border py-12">
        <SectionTitle kicker="How it works">Three steps, no detours.</SectionTitle>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["01", "Pick a tool", "Merge, split, compress, sign, convert, repair."],
            ["02", "Choose your file", "It opens locally - nothing is sent anywhere."],
            ["03", "Save the result", "Straight back to your device, with a history entry for later."],
          ].map(([n, title, body]) => (
            <li key={n} className="rounded-lg border border-border bg-surface p-4">
              <span className="font-mono text-[10px] text-accent-strong">{n}</span>
              <h3 className="mt-1 text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* features */}
      <section className="border-t border-border py-12">
        <SectionTitle kicker="What you get">Fixes first.</SectionTitle>
        <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {FEATURES.map(([title, body]) => (
            <li key={title} className="flex gap-2.5">
              <Check className="mt-0.5 h-4 w-4 flex-none text-accent-strong" aria-hidden />
              <div>
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs text-muted">
          Next on the roadmap: compression to a target size, and OCR for scans.
        </p>
      </section>

      {/* pricing */}
      <section className="border-t border-border py-12">
        <SectionTitle kicker="Pricing">No subscription, ever.</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface p-5">
            <h3 className="text-sm font-semibold">Free</h3>
            <p className="text-xs text-muted">for everyone</p>
            <p className="mt-3 font-display text-3xl font-bold">$0</p>
            <ul className="mt-4 space-y-2 text-xs text-muted">
              {["Every tool, unlimited processing", "10-file history", "One saved signature"].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-accent-strong" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-accent-strong/50 bg-accent-subtle/40 p-5">
            <h3 className="text-sm font-semibold">Pro</h3>
            <p className="text-xs text-muted">for people who live in PDFs</p>
            <p className="mt-3 font-display text-3xl font-bold">
              $14 <span className="text-sm font-normal text-muted">once</span>
            </p>
            <ul className="mt-4 space-y-2 text-xs text-muted">
              {["Unlimited history and signatures", "Auto-download", "Early access to new tools"].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-accent-strong" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* faq */}
      <section className="border-t border-border py-12">
        <SectionTitle kicker="FAQ">The real objections.</SectionTitle>
        <div className="divide-y divide-border rounded-lg border border-border bg-surface px-4">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-3">
              <summary className="cursor-pointer list-none text-sm font-medium marker:hidden">
                <span className="flex items-center justify-between gap-3">
                  {q}
                  <span className="text-muted transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* final cta */}
      <section className="rounded-xl border border-border bg-surface px-6 py-10 text-center">
        <Lock className="mx-auto mb-3 h-6 w-6 text-accent-strong" aria-hidden />
        <h2 className="font-display text-2xl font-bold tracking-tight">Stop handing your documents to websites.</h2>
        <p className="mt-2 text-sm text-muted">pdfkan is already on your device.</p>
        <div className="mt-5 flex justify-center">
          <Button onClick={() => (window.location.hash = "/")}>Open the toolbox</Button>
        </div>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-muted">
          <Smartphone className="h-3.5 w-3.5" aria-hidden /> Works offline
          <span aria-hidden>·</span>
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Nothing uploaded
          <span aria-hidden>·</span>
          <FileSearch className="h-3.5 w-3.5" aria-hidden /> Open engines
        </p>
      </section>
    </div>
  );
}
