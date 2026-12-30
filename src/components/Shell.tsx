import { useEffect, useState, type ReactNode } from "react";
import { Clock, FilePenLine, LayoutTemplate, Library, ListChecks, Menu, Moon, Search, Settings, Sun, WifiOff, X, Info } from "lucide-react";
import { useSettings } from "../lib/settings";
import { CATEGORIES, CATEGORY_LABEL, TOOLS } from "../tools/registry";
import { cx } from "../lib/utils";

// Native Android bridge for system bar theme
function setNativeSystemBarTheme(isDark: boolean) {
  if (typeof window !== "undefined" && (window as any).AndroidBridge) {
    try {
      (window as any).AndroidBridge.setSystemBarTheme(isDark);
    } catch {
      // Ignore if bridge not available
    }
  }
}

export function useIsDark(): boolean {
  const { settings } = useSettings();
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return settings.theme === "dark" || (settings.theme === "system" && systemDark);
}

function Wordmark() {
  return (
    <a href="#/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight" aria-label="pdfkan, ke beranda">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="5.5" y="2.75" width="13" height="18.5" rx="2.6" stroke="var(--color-accent-strong)" strokeWidth="1.8" />
        <path d="M9 12h6M9 16h4" stroke="var(--color-text-muted)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      pdfkan
      <span className="mb-0.5 inline-block h-2 w-2 self-end rounded-full bg-accent-strong" aria-hidden />
    </a>
  );
}

function SideNav({ route, onNavigate }: { route: string; onNavigate?: () => void }) {
  const { update } = useSettings();
  const dark = useIsDark();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = TOOLS.filter((t) => `${t.name} ${t.description}`.toLowerCase().includes(q));

  const linkClass = (active: boolean) =>
    cx(
      "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors duration-fast",
      active ? "bg-surface-2 font-semibold text-text" : "text-muted hover:bg-surface hover:text-text"
    );

  return (
    <nav aria-label="Navigasi utama" className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <Wordmark />
        {onNavigate ? (
          <button onClick={onNavigate} aria-label="Tutup menu" className="grid h-8 w-8 place-items-center rounded-pill text-muted hover:bg-surface-2 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari alat..."
          aria-label="Cari alat"
          className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm placeholder:text-muted focus:outline-2 focus:outline-focus"
        />
      </div>

      <div className="-mx-1 flex-1 overflow-y-auto px-1 pb-2 no-scrollbar">
        {CATEGORIES.filter((c) => c !== "ALL").map((cat) => {
          const items = filtered.filter((t) => t.category === cat);
          if (items.length === 0) return null;
          return (
            <div key={cat} className="mb-3">
              <p className="px-2.5 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[.12em] text-accent-strong">{CATEGORY_LABEL[cat]}</p>
              {items.map((t) => {
                const Icon = t.icon;
                return (
                  <a key={t.id} href={`#${t.route}`} onClick={onNavigate} className={linkClass(route === t.route)}>
                    <Icon className="h-4 w-4 flex-none" aria-hidden />
                    <span className="truncate">{t.name}</span>
                  </a>
                );
              })}
            </div>
          );
        })}
        {filtered.length === 0 ? <p className="px-2.5 py-4 text-sm text-muted">Tidak ada alat yang cocok.</p> : null}
      </div>

      <div className="grid gap-0.5 border-t border-border pt-3 pb-2 pb-[env(safe-area-inset-bottom)]">
        <a href="#/workspace" onClick={onNavigate} className={linkClass(route === "/workspace")}>
          <FilePenLine className="h-4 w-4" aria-hidden /> Ruang Kerja
        </a>
        <a href="#/create" onClick={onNavigate} className={linkClass(route === "/create")}>
          <LayoutTemplate className="h-4 w-4" aria-hidden /> Buat PDF
        </a>
        <a href="#/library" onClick={onNavigate} className={linkClass(route === "/library")}>
          <Library className="h-4 w-4" aria-hidden /> Pustaka
        </a>
        <a href="#/batch" onClick={onNavigate} className={linkClass(route === "/batch")}>
          <ListChecks className="h-4 w-4" aria-hidden /> Batch
        </a>
        <a href="#/activity" onClick={onNavigate} className={linkClass(route === "/activity")}>
          <Clock className="h-4 w-4" aria-hidden /> Aktivitas
        </a>
        <a href="#/about" onClick={onNavigate} className={linkClass(route === "/about")}>
          <Info className="h-4 w-4" aria-hidden /> Tentang
        </a>
        <a href="#/settings" onClick={onNavigate} className={linkClass(route === "/settings")}>
          <Settings className="h-4 w-4" aria-hidden /> Pengaturan
        </a>
        <button
          onClick={() => {
            const newTheme = dark ? "light" : "dark";
            update({ theme: newTheme });
            setNativeSystemBarTheme(newTheme === "dark");
          }}
          className={cx(linkClass(false), "text-left")}
          aria-label={dark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
        >
          {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
          {dark ? "Tema terang" : "Tema gelap"}
        </button>
        <p className="mt-2 px-2.5 font-mono text-[9px] uppercase tracking-wider text-muted">&copy; 2026 Naonao</p>
      </div>
    </nav>
  );
}

export function Shell({ route, children }: { route: string; children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const dark = useIsDark();

  // Notify native Android of theme changes
  useEffect(() => {
    setNativeSystemBarTheme(dark);
  }, [dark]);

  useEffect(() => {
    setNavOpen(false);
  }, [route]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  return (
    <div className="min-h-dvh lg:flex bg-bg">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 flex-none border-r border-border bg-bg lg:block safe-top">
        <SideNav route={route} />
      </aside>

      {/* mobile drawer */}
      {navOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden safe-top safe-bottom">
          <div className="absolute inset-0 bg-black/40" onClick={() => setNavOpen(false)} aria-hidden />
          <div className="absolute left-0 top-0 h-full w-[min(300px,85vw)] border-r border-border bg-bg shadow-pop safe-top safe-bottom">
            <SideNav route={route} onNavigate={() => setNavOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="min-w-0 flex-1 min-vh-100">
        {/* mobile top bar */}
        <header className="sticky top-0 z-40 flex h-header items-center justify-between border-b border-border bg-bg/85 px-4 backdrop-blur lg:hidden pt-4 pt-[env(safe-area-inset-top)] safe-top">
          <button onClick={() => setNavOpen(true)} aria-label="Buka menu" className="grid h-9 w-9 place-items-center rounded-pill text-muted hover:bg-surface-2">
            <Menu className="h-5 w-5" />
          </button>
          <Wordmark />
          <a href="#/activity" aria-label="Aktivitas" className="grid h-9 w-9 place-items-center rounded-pill text-muted hover:bg-surface-2">
            <Clock className="h-5 w-5" />
          </a>
        </header>
        {!online ? (
          <p role="status" className="flex items-center gap-2 border-b border-warning/40 bg-warning/10 px-4 py-2 text-xs font-medium text-warning lg:px-8 safe-horizontal">
            <WifiOff className="h-3.5 w-3.5 flex-none" aria-hidden />
            Mode offline — semua alat tetap berfungsi di perangkat ini.
          </p>
        ) : null}
        <main className="min-w-0 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] keyboard-aware">{children}</main>
      </div>
    </div>
  );
}
