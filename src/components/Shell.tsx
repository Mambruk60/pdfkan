import { useEffect, useRef, useState, type ReactNode } from "react";
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { Clock, FilePenLine, LayoutTemplate, Library, ListChecks, Menu, Moon, Search, Settings, Sun, WifiOff, X, Info } from "lucide-react";
import { useSettings } from "../lib/settings";
import { CATEGORIES, CATEGORY_LABEL, TOOLS } from "../tools/registry";
import { cx } from "../lib/utils";

// Native Android system bar icons follow the app theme (via Capacitor SystemBars).
function setNativeSystemBarTheme(isDark: boolean) {
  if (!Capacitor.isNativePlatform()) return;
  SystemBars.setStyle({ style: isDark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {
    /* ignore if the shell does not provide the SystemBars plugin */
  });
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

function SideNav({
  route,
  onNavigate,
  onClose,
}: {
  route: string;
  onNavigate?: () => void;
  onClose?: () => void;
}) {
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
    <nav
      aria-label="Navigasi utama"
      className="flex h-full min-h-0 flex-col gap-3"
      style={{
        paddingTop: "calc(1rem + var(--safe-area-inset-top))",
        paddingBottom: "calc(1rem + var(--safe-area-inset-bottom))",
        paddingLeft: "calc(1rem + var(--safe-area-inset-left))",
        paddingRight: "calc(1rem + var(--safe-area-inset-right))",
      }}
    >
      <div className="flex flex-none items-center justify-between">
        <Wordmark />
        {onClose ? (
          <button onClick={onClose} aria-label="Tutup menu" className="grid h-9 w-9 place-items-center rounded-pill text-muted hover:bg-surface-2 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="relative flex-none">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari alat..."
          aria-label="Cari alat"
          className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm placeholder:text-muted focus:outline-2 focus:outline-focus"
        />
      </div>

      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2 no-scrollbar">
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

      <div className="grid max-h-[45%] flex-none gap-0.5 overflow-y-auto border-t border-border pt-3 no-scrollbar">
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
  const drawerHistoryRef = useRef(false);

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

  // Drawer: lock background scroll, close on Escape / back button (history), restore on close.
  useEffect(() => {
    if (!navOpen) return;

    try {
      window.history.pushState({ ...(window.history.state ?? {}), __pdfkanDrawer: true }, "");
      drawerHistoryRef.current = true;
    } catch {
      drawerHistoryRef.current = false;
    }

    const onPop = () => {
      drawerHistoryRef.current = false;
      setNavOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      if (drawerHistoryRef.current) {
        drawerHistoryRef.current = false;
        // Closed programmatically (close button, overlay, Escape): drop the pushed entry.
        if (window.history.state && window.history.state.__pdfkanDrawer) {
          window.history.back();
        }
      }
    };
  }, [navOpen]);

  // Navigating from a drawer link: clear the drawer history marker before the hash change.
  const closeDrawerForNavigation = () => {
    if (window.history.state && window.history.state.__pdfkanDrawer) {
      window.history.replaceState({ ...window.history.state, __pdfkanDrawer: false }, "");
    }
    setNavOpen(false);
  };

  return (
    <div className="min-h-viewport lg:flex bg-bg">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 flex-none border-r border-border bg-bg lg:block">
        <SideNav route={route} onNavigate={closeDrawerForNavigation} />
      </aside>

      {/* mobile drawer */}
      {navOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <div className="absolute inset-0 bg-black/40" onClick={() => setNavOpen(false)} aria-hidden />
          <div className="absolute left-0 top-0 flex h-full w-[min(300px,85vw)] flex-col border-r border-border bg-bg shadow-pop">
            <SideNav
              route={route}
              onNavigate={closeDrawerForNavigation}
              onClose={() => setNavOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* mobile top bar: safe-area top keeps content below the status bar/notch */}
        <header
          className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur lg:hidden"
          style={{ paddingTop: "var(--safe-area-inset-top)" }}
        >
          <div
            className="flex h-header items-center justify-between"
            style={{
              paddingLeft: "calc(1rem + var(--safe-area-inset-left))",
              paddingRight: "calc(1rem + var(--safe-area-inset-right))",
            }}
          >
            <button onClick={() => setNavOpen(true)} aria-label="Buka menu" className="grid h-9 w-9 place-items-center rounded-pill text-muted hover:bg-surface-2">
              <Menu className="h-5 w-5" />
            </button>
            <Wordmark />
            <a href="#/activity" aria-label="Aktivitas" className="grid h-9 w-9 place-items-center rounded-pill text-muted hover:bg-surface-2">
              <Clock className="h-5 w-5" />
            </a>
          </div>
        </header>
        {!online ? (
          <p
            role="status"
            className="flex items-center gap-2 border-b border-warning/40 bg-warning/10 py-2 text-xs font-medium text-warning"
            style={{
              paddingLeft: "calc(1rem + var(--safe-area-inset-left))",
              paddingRight: "calc(1rem + var(--safe-area-inset-right))",
            }}
          >
            <WifiOff className="h-3.5 w-3.5 flex-none" aria-hidden />
            Mode offline — semua alat tetap berfungsi di perangkat ini.
          </p>
        ) : null}
        <main
          className="min-w-0 flex-1 keyboard-aware"
          style={{
            paddingLeft: "var(--safe-area-inset-left)",
            paddingRight: "var(--safe-area-inset-right)",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
