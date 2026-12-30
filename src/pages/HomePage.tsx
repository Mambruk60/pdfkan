import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { Button, EmptyState, Pill } from "../components/ui";
import { CATEGORIES, CATEGORY_LABEL, TOOLS, type ToolMeta } from "../tools/registry";

function DirectoryRow({ tool, index }: { tool: ToolMeta; index: number }) {
  const Icon = tool.icon;
  return (
    <li>
      <a
        href={`#${tool.route}`}
        className="group -mx-2 flex items-center gap-4 rounded-md px-2 py-4 hover:bg-surface/70"
      >
        <span className="w-8 flex-none font-mono text-xs text-muted">{String(index + 1).padStart(2, "0")}</span>
        <span className="grid h-9 w-9 flex-none place-items-center rounded-md bg-accent-subtle text-accent-strong">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-semibold">{tool.name}</span>
          <span className="block break-words text-xs leading-snug text-muted">{tool.description}</span>
        </span>
        <span className="hidden rounded-pill border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted sm:block">
          {CATEGORY_LABEL[tool.category]}
        </span>
        <ArrowRight className="h-4 w-4 flex-none text-muted transition-transform duration-fast group-hover:translate-x-0.5" aria-hidden />
      </a>
    </li>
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
    <div className="mx-auto w-full max-w-content px-4 lg:px-10">
      <section className="pb-8 pt-10 lg:pt-14">
        <p className="font-mono text-[11px] uppercase tracking-[.12em] text-accent-strong">Mesin PDF privat</p>
        <h1 className="mt-3 max-w-2xl font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
          Stop Upload, Kamu Punya <span className="text-accent-strong">Privacy</span>
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted">
          Setiap alat berjalan di perangkatmu. Tanpa unggahan, tanpa akun, tanpa pelacakan.
        </p>
        <div className="relative mt-6 max-w-md">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari alat (gabung, kompres, kunci...)"
            aria-label="Cari alat"
            className="h-11 w-full rounded-pill border border-border bg-surface pl-11 pr-4 text-sm placeholder:text-muted focus:outline-2 focus:outline-focus"
          />
        </div>
      </section>

      <section aria-labelledby="direktori-alat">
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <h2 id="direktori-alat" className="mr-auto font-mono text-[11px] uppercase tracking-[.12em] text-muted">
            {filtered.length} alat
          </h2>
          {CATEGORIES.map((c) => (
            <Pill key={c} active={cat === c} onClick={() => setCat(c)}>
              {CATEGORY_LABEL[c]}
            </Pill>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="pt-6">
            <EmptyState
              title="Tidak ada alat yang cocok."
              body="Coba kata kunci lain atau bersihkan filter."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setCat("ALL");
                  }}
                >
                  Atur ulang
                </Button>
              }
            />
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {filtered.map((t, i) => (
              <DirectoryRow key={t.id} tool={t} index={i} />
            ))}
          </ol>
        )}
      </section>

      <footer className="mt-6 border-t border-border py-8 text-xs text-muted">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>pdfkan - setiap berkas tetap di perangkatmu. &copy; 2026 Naonao.</span>
          <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Footer">
            <a href="#/about" className="hover:text-text">
              Tentang
            </a>
            <a href="#/thanks" className="hover:text-text">
              Terima kasih
            </a>
            <a href="#/privacy" className="hover:text-text">
              Privasi
            </a>
            <a href="#/terms" className="hover:text-text">
              Ketentuan
            </a>
            <a href="#/settings" className="hover:text-text">
              Pengaturan
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
