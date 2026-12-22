import { useState } from "react";
import { useSettings, DEFAULT_SETTINGS, type Theme } from "../lib/settings";
import { clearHistory } from "../lib/history";
import { Button, Field, Input, Segmented, Select, Switch } from "../components/ui";
import { useToast } from "../components/Toast";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 font-mono text-[11px] uppercase tracking-[.12em] text-accent-strong">{title}</h2>
      <div className="rounded-lg border border-border bg-surface px-4">{children}</div>
    </section>
  );
}

function Row({ title, sub, control }: { title: string; sub?: string; control: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-3.5 last:border-b-0">
      <div>
        <div className="text-sm font-medium">{title}</div>
        {sub ? <div className="mt-0.5 text-xs text-muted">{sub}</div> : null}
      </div>
      {control}
    </div>
  );
}

export function SettingsPage() {
  const { settings, update } = useSettings();
  const toast = useToast();
  const [author, setAuthor] = useState(settings.defaultAuthor);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16">
      <header className="pb-6 pt-8">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Settings<span className="text-accent-strong">.</span>
        </h1>
        <p className="mt-1 text-sm text-muted">Everything is stored on this device only.</p>
      </header>

      <Section title="Appearance">
        <div className="py-4">
          <Segmented<Theme>
            label="Theme"
            value={settings.theme}
            onChange={(theme) => update({ theme })}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "System" },
            ]}
          />
        </div>
        <Row
          title="Haptic feedback"
          sub="Vibrate when tapping buttons"
          control={<Switch label="Haptic feedback" checked={settings.haptics} onChange={(haptics) => update({ haptics })} />}
        />
      </Section>

      <Section title="Automation">
        <Row
          title="Auto-download"
          sub="Save results automatically"
          control={<Switch label="Auto-download" checked={settings.autoDownload} onChange={(autoDownload) => update({ autoDownload })} />}
        />
        <div className="py-4">
          <Field label="Default author" htmlFor="author" hint="Used for document metadata when you set it.">
            <Input
              id="author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              onBlur={() => update({ defaultAuthor: author.trim() })}
              placeholder="Your name"
            />
          </Field>
        </div>
      </Section>

      <Section title="Privacy">
        <Row
          title="Auto-wipe history"
          sub="Delete history entries older than 24 hours"
          control={<Switch label="Auto-wipe history" checked={settings.autoWipeHistory} onChange={(autoWipeHistory) => update({ autoWipeHistory })} />}
        />
        <Row
          title="History limit"
          sub="Maximum entries kept"
          control={
            <Select
              aria-label="History limit"
              className="w-36"
              value={settings.historyLimit}
              onChange={(e) => update({ historyLimit: Number(e.target.value) })}
            >
              <option value={5}>5 files</option>
              <option value={10}>10 files</option>
              <option value={20}>20 files</option>
              <option value={50}>50 files</option>
              <option value={0}>Unlimited</option>
            </Select>
          }
        />
      </Section>

      <Section title="Danger zone">
        <Row
          title="Restore defaults"
          sub="Reset every setting"
          control={
            <Button variant="secondary" onClick={() => { update(DEFAULT_SETTINGS); setAuthor(DEFAULT_SETTINGS.defaultAuthor); toast("info", "Settings restored"); }}>
              Restore
            </Button>
          }
        />
        <Row
          title="Erase all data"
          sub="Settings and history - cannot be undone"
          control={
            <Button
              variant="danger"
              onClick={async () => {
                await clearHistory();
                update(DEFAULT_SETTINGS);
                setAuthor("");
                toast("info", "All local data erased");
              }}
            >
              Erase
            </Button>
          }
        />
      </Section>

      <p className="text-center font-mono text-[10px] uppercase tracking-wider text-muted">pdfkan v0.1.0</p>
    </div>
  );
}
