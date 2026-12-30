import { useState } from "react";
import { useSettings, DEFAULT_SETTINGS, type Theme } from "../lib/settings";
import { clearHistory } from "../lib/history";
import { clearLibrary } from "../lib/library";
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
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-6 lg:px-8">
      <header className="pb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Pengaturan<span className="text-accent-strong">.</span>
        </h1>
        <p className="mt-1 text-sm text-muted">Semua tersimpan hanya di perangkat ini.</p>
      </header>

      <Section title="Tampilan">
        <div className="py-4">
          <Segmented<Theme>
            label="Tema"
            value={settings.theme}
            onChange={(theme) => update({ theme })}
            options={[
              { value: "light", label: "Terang" },
              { value: "dark", label: "Gelap" },
              { value: "system", label: "Sistem" },
            ]}
          />
        </div>
        <Row
          title="Getaran"
          sub="Bergetar saat tombol diketuk"
          control={<Switch label="Getaran" checked={settings.haptics} onChange={(haptics) => update({ haptics })} />}
        />
      </Section>

      <Section title="Otomatisasi">
        <Row
          title="Unduh otomatis"
          sub="Simpan hasil secara otomatis"
          control={<Switch label="Unduh otomatis" checked={settings.autoDownload} onChange={(autoDownload) => update({ autoDownload })} />}
        />
        <div className="py-4">
          <Field label="Penulis default" htmlFor="author" hint="Dipakai untuk metadata dokumen saat kamu mengisinya.">
            <Input
              id="author"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              onBlur={() => update({ defaultAuthor: author.trim() })}
              placeholder="Namamu"
            />
          </Field>
        </div>
      </Section>

      <Section title="Privasi">
        <Row
          title="Hapus riwayat otomatis"
          sub="Hapus entri yang lebih dari 24 jam"
          control={<Switch label="Hapus riwayat otomatis" checked={settings.autoWipeHistory} onChange={(autoWipeHistory) => update({ autoWipeHistory })} />}
        />
        <Row
          title="Batas riwayat"
          sub="Entri maksimum yang disimpan"
          control={
            <Select
              aria-label="Batas riwayat"
              className="w-36"
              value={settings.historyLimit}
              onChange={(e) => update({ historyLimit: Number(e.target.value) })}
            >
              <option value={5}>5 berkas</option>
              <option value={10}>10 berkas</option>
              <option value={20}>20 berkas</option>
              <option value={50}>50 berkas</option>
              <option value={0}>Tanpa batas</option>
            </Select>
          }
        />
      </Section>

      <Section title="Zona bahaya">
        <Row
          title="Kembalikan default"
          sub="Atur ulang semua pengaturan"
          control={
            <Button
              variant="secondary"
              onClick={() => {
                update(DEFAULT_SETTINGS);
                setAuthor(DEFAULT_SETTINGS.defaultAuthor);
                toast("info", "Pengaturan dikembalikan");
              }}
            >
              Kembalikan
            </Button>
          }
        />
        <Row
          title="Hapus semua data"
          sub="Pengaturan, riwayat, dan Pustaka - tidak bisa dibatalkan"
          control={
            <Button
              variant="danger"
              onClick={async () => {
                await clearHistory();
                await clearLibrary();
                update(DEFAULT_SETTINGS);
                setAuthor("");
                toast("info", "Semua data lokal dihapus");
              }}
            >
              Hapus
            </Button>
          }
        />
      </Section>

      <p className="text-center font-mono text-[10px] uppercase tracking-wider text-muted">pdfkan v0.1.0 &middot; &copy; 2026 Naonao</p>
    </div>
  );
}
