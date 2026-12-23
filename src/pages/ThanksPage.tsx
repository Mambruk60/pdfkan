import { EmptyState } from "../components/ui";

export function ThanksPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-6 lg:px-8">
      <header className="pb-6">
        <span className="font-mono text-[10px] naikpercase tracking-[.16em] text-accent-strong">Penghargaan</span>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
          Para pendukung<span className="text-accent-strong">.</span>
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted">
          pdfkan dibiayai sendiri. Halaman ini untuk orang-orang yang membantu agar tetap gratis dan privat.
        </p>
      </header>
      <EmptyState
        title="Belum ada pendukung."
        body="Kalau ada yang berkontribusi, namanya muncul di sini. Pustaka open source di balik pdfkan ada di halaman Tentang."
      />
    </div>
  );
}
