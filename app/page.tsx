import Studio from "@/components/Studio";
import { BRAND } from "@/lib/brand";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-6 sm:px-6 lg:px-8">
        <span className="font-display text-lg font-semibold tracking-wide text-hh-yellow sm:text-xl">
          HH GOA <span className="text-hh-cream/50">/ frame lab</span>
        </span>
        <a
          href={BRAND.applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs font-bold uppercase tracking-widest text-hh-cream/70 hover:text-hh-yellow sm:text-sm"
        >
          Apply →
        </a>
      </nav>

      <main className="flex-1">
        <Studio />
      </main>

      <footer className="border-t border-hh-cream/10 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-3 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-hh-cream/40">
            {BRAND.tagline}
          </p>
          <p className="font-mono text-xs text-hh-cream/40">
            Unofficial fan-built tool for{" "}
            <a href={BRAND.siteUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-hh-yellow">
              Hacker House Goa 2026
            </a>{" "}
            · Runs entirely from your photo — nothing is uploaded unless you tap Share.
          </p>
        </div>
      </footer>
    </div>
  );
}
