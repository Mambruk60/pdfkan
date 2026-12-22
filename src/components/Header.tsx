import { useEffect, useState } from "react";
import { ArrowLeft, ChevronDown, Clock, Moon, Sun } from "lucide-react";
import { IconButton } from "./ui";
import { useSettings } from "../lib/settings";
import { navigate } from "../lib/router";
import { CATEGORIES, TOOLS } from "../tools/registry";
import { cx } from "../lib/utils";

export function Header({
  route,
  activityOpen,
  onToggleActivity,
}: {
  route: string;
  activityOpen: boolean;
  onToggleActivity: () => void;
}) {
  const tool = TOOLS.find((t) => t.route === route);
  const [menuOpen, setMenuOpen] = useState(false);
  const { settings, update } = useSettings();
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [route]);

  const dark = settings.theme === "dark" || (settings.theme === "system" && systemDark);

  return (
    <header className="sticky top-0 z-40 h-header border-b border-border bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-full max-w-content items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-2">
          {tool ? (
            <IconButton label="Back" onClick={() => navigate("/")}>
              <ArrowLeft className="h-5 w-5" />
            </IconButton>
          ) : null}
          <a
            href="#/"
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight"
            aria-label="pdfkan home"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M5 2.5h9.5L20 8v13.5H5V2.5z" stroke="var(--color-accent-strong)" strokeWidth="1.8" />
              <path d="M9 12h6.5M9 16h4" stroke="var(--color-text-muted)" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            pdfkan
            <span className="mb-0.5 inline-block h-2 w-2 self-end rounded-full bg-accent-strong" aria-hidden />
          </a>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex h-8 items-center gap-1 rounded-pill px-2 font-mono text-[11px] uppercase tracking-wider text-muted hover:bg-surface-2 hover:text-text"
            >
              {tool ? tool.name : "All tools"}
              <ChevronDown className={cx("h-3.5 w-3.5 transition-transform", menuOpen && "rotate-180")} aria-hidden />
            </button>
            {menuOpen ? (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden />
                <nav
                  role="menu"
                  aria-label="Switch tool"
                  className="absolute left-0 top-10 z-50 max-h-[70vh] w-72 overflow-y-auto rounded-lg border border-border bg-bg p-2 shadow-pop"
                >
                  {CATEGORIES.filter((c) => c !== "ALL").map((cat) => (
                    <div key={cat}>
                      <p className="px-2 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[.12em] text-accent-strong">
                        {cat}
                      </p>
                      {TOOLS.filter((t) => t.category === cat).map((t) => {
                        const Icon = t.icon;
                        return (
                          <a
                            key={t.id}
                            role="menuitem"
                            href={`#${t.route}`}
                            className="flex items-start gap-3 rounded-md px-2 py-2 hover:bg-surface"
                          >
                            <span className="mt-0.5 grid h-8 w-8 flex-none place-items-center rounded-md bg-accent-subtle text-accent-strong">
                              <Icon className="h-4 w-4" aria-hidden />
                            </span>
                            <span>
                              <span className="block text-sm font-semibold">{t.name}</span>
                              <span className="block text-xs text-muted">{t.description}</span>
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  ))}
                </nav>
              </>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <a href="#/about" className="hidden items-center gap-1.5 px-2 text-xs text-muted hover:text-text sm:flex">
            About
          </a>
          <IconButton
            label={dark ? "Switch to light theme" : "Switch to dark theme"}
            onClick={() => update({ theme: dark ? "light" : "dark" })}
          >
            {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </IconButton>
          <IconButton label="Open activity" active={activityOpen} onClick={onToggleActivity}>
            <Clock className="h-5 w-5" />
          </IconButton>
        </div>
      </div>
    </header>
  );
}
