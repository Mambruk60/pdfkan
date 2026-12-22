import { EmptyState } from "../components/ui";

export function ThanksPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16">
      <header className="pb-6 pt-10">
        <span className="font-mono text-[10px] uppercase tracking-[.16em] text-accent-strong">Acknowledgments</span>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight">
          The supporters<span className="text-accent-strong">.</span>
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted">
          pdfkan is a self-funded project. This page is for the people who help keep it free and private.
        </p>
      </header>
      <EmptyState
        title="No supporters yet."
        body="When people contribute, their names land here. The open-source libraries behind pdfkan are listed on the About page."
      />
    </div>
  );
}
