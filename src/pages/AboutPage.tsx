import { Button } from "../components/ui";

const CREDITS = [
  ["pdf-lib", "Reads, edits and writes PDF files locally."],
  ["pdf.js", "Renders pages and reads text."],
  ["fflate", "Zips exported files in the browser."],
  ["idb", "Keeps your history in IndexedDB."],
  ["React + Vite", "The interface and its build."],
  ["Tailwind CSS", "The styling system behind the tokens."],
  ["lucide", "Open-source icons."],
];

export function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16">
      <header className="pb-8 pt-10">
        <span className="rounded-pill border border-accent-strong/30 bg-accent-subtle px-3 py-1 text-[10px] font-semibold uppercase tracking-[.16em] text-accent-strong">
          Private PDF engine
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] tracking-tight">
          PDF tools that never phone home<span className="text-accent-strong">.</span>
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted">
          Merge, split, compress, sign and protect documents right here. Free, no account, no ads - your files
          never leave this tab.
        </p>
        <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-muted">
          v0.1.0 · works offline · open source
        </p>
        <div className="mt-6 flex gap-2">
          <Button onClick={() => (window.location.hash = "/")}>Browse tools</Button>
          <Button variant="secondary" onClick={() => (window.location.hash = "/thanks")}>
            Supporters
          </Button>
        </div>
      </header>

      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl font-semibold">How it works</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ["01", "Pick a tool", "Choose what you want to do. No account, no install, no waiting room."],
            ["02", "Drop your file", "It opens right in your browser. Nothing uploads."],
            ["03", "Save the result", "Processed on the spot, straight back to your device."],
          ].map(([n, title, body]) => (
            <li key={n} className="rounded-lg border border-border bg-surface p-4">
              <span className="font-mono text-[10px] text-accent-strong">{n}</span>
              <h3 className="mt-1 text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl font-semibold">Private by construction</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {[
            ["Runs on your device", "Every tool executes locally. Nothing is uploaded anywhere, ever."],
            ["Files live in memory", "Documents stay in temporary memory. Closing the tab wipes them."],
            ["History stays local", "Results are kept in this browser's storage so you can re-download them."],
            ["No trackers", "No analytics, no ads, no third-party scripts."],
          ].map(([title, body]) => (
            <li key={title} className="rounded-lg border border-border bg-surface p-4">
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Built with open source</h2>
        <p className="mb-3 text-sm text-muted">pdfkan stands on these free libraries. Thank you to their maintainers.</p>
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface px-4">
          {CREDITS.map(([name, what]) => (
            <li key={name} className="flex items-baseline justify-between gap-4 py-3">
              <span className="text-sm font-semibold">{name}</span>
              <span className="text-right text-xs text-muted">{what}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
