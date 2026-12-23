import { useState } from "react";
import { Search } from "lucide-react";
import { Button, EmptyState, Pill } from "../components/ui";
import { CATEGORIES, TOOLS, type ToolMeta } from "../tools/registry";

function ToolCard({ tool }: { tool: ToolMeta }) {
  const Icon = tool.icon;
  return (
    <a
      href={`#${tool.route}`}
      className="group rounded-lg border border-border bg-surface p-5 transition-all duration-fast hover:-translate-y-0.5 hover:border-accent-strong/40"
    >
      <span className="mb-3 grid h-10 w-10 place-items-center rounded-md bg-accent-subtle text-accent-strong">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <h2 className="text-base font-semibold">{tool.name}</h2>
      <p className="mt-1 text-[13px] leading-snug text-muted">{tool.description}</p>
    </a>
  );
}

export function HomePage() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("ALL");

  const filtered = TOOLS.filter(
    (t) =>
      (cat === "ALL" || t.category === cat) &&
      `${t.name} ${t.description}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="mx-auto w-full max-w-content px-4">
      <section className="pb-6 pt-10 text-center sm:pt-14">
        <span className="rounded-pill border border-accent-strong/30 bg-accent-subtle px-3 py-1 text-[10px] font-semibold uppercase tracking-[.16em] text-accent-strong">
          Private PDF engine
        </span>
        <h1 className="mx-auto mt-4 max-w-2xl font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
          Stop Upload kam pu <span className="text-accent-strong">privacy</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted">
          Every tool runs on your device. No uploads, no account, no tracking.
        </p>
        <div className="relative mx-auto mt-6 max-w-md">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools (merge, compress, protect...)"
            aria-label="Search tools"
            className="h-11 w-full rounded-pill border border-border bg-surface pl-11 pr-4 text-sm placeholder:text-muted focus:outline-2 focus:outline-focus"
          />
        </div>
      </section>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {CATEGORIES.map((c) => (
          <Pill key={c} active={cat === c} onClick={() => setCat(c)}>
            {c}
          </Pill>
        ))}
        <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-muted">
          {filtered.length} module{filtered.length === 1 ? "" : "s"} active
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tools matched."
          body="Try a different keyword or clear the filters."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCat("ALL");
              }}
            >
              Reset dashboard
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 pb-10 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <ToolCard key={t.id} tool={t} />
          ))}
        </div>
      )}

      <footer className="border-t border-border py-8 text-xs text-muted">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>pdfkan - every file stays on your device.</span>
          <nav className="flex gap-4" aria-label="Footer">
            <a href="#/about" className="hover:text-text">
              About
            </a>
            <a href="#/thanks" className="hover:text-text">
              Thanks
            </a>
            <a href="#/settings" className="hover:text-text">
              Settings
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
