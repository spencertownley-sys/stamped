"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useHydrated, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { totals } from "@/lib/stats";
import { COUNTRY_TOTAL } from "@/lib/places";
import { initAnalytics } from "@/lib/analytics";
import { useAutoSync, useUser } from "@/lib/sync";
import PlaceSheet from "./PlaceSheet";
import ShareDialog from "./ShareDialog";

const PRIMARY = [
  { href: "/", label: "Map", icon: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15" },
  { href: "/globe", label: "Globe", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" },
  { href: "/list", label: "List", icon: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" },
  { href: "/swipe", label: "Swipe", icon: "M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 9l6 6M15 9l-6 6" },
  { href: "/passport", label: "Passport", icon: "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM12 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM9 17h6" },
  { href: "/stats", label: "Stats", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
];
const MORE = [
  { href: "/timeline", label: "Timeline replay" },
  { href: "/review", label: "Year in review" },
  { href: "/trips", label: "Trip journal" },
  { href: "/food", label: "Food passport" },
  { href: "/when", label: "Best time to go" },
  { href: "/islands", label: "Island collector" },
  { href: "/quiz", label: "Flag and map quiz" },
  { href: "/compare", label: "Compare with a friend" },
  { href: "/countries", label: "Country guide" },
  { href: "/settings", label: "Settings and account" },
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function Counter() {
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const n = hydrated ? totals(entries).countries : 0;
  return (
    <Link href="/stats" className="stamp-text flex items-baseline gap-1 rounded-md border-2 border-visited px-2 py-0.5 text-visited">
      {/* Named by its content, so the visible number starts the accessible name (WCAG 2.5.3). */}
      <span className="tnum text-lg">{hydrated ? n : "–"}</span>
      <span className="text-xs">
        <span aria-hidden>/ </span>
        <span className="sr-only"> of </span>
        {COUNTRY_TOTAL}
        <span className="sr-only"> countries visited</span>
      </span>
    </Link>
  );
}

function SyncBadge() {
  const { user } = useUser();
  const state = useAutoSync(user);
  if (!user) return null;
  const text = { idle: "", syncing: "Saving…", saved: "Synced", error: "Sync paused" }[state];
  return (
    <span className="hidden text-xs text-ink-2 sm:inline" role="status">
      {text}
    </span>
  );
}

/** Links that highlight the current page. usePathname needs a Suspense boundary under Cache Components. */
function NavLinks({ variant, active }: { variant: "top" | "bottom"; active?: (href: string) => boolean }) {
  const on = (href: string) => active?.(href) ?? false;
  if (variant === "top")
    return PRIMARY.map((n) => (
      <Link key={n.href} href={n.href} aria-current={on(n.href) ? "page" : undefined} className={`rounded-lg px-3 py-2 text-[15px] font-medium ${on(n.href) ? "bg-ink text-paper" : "hover:bg-paper-2"}`}>
        {n.label}
      </Link>
    ));
  return PRIMARY.map((n) => (
    <li key={n.href}>
      <Link href={n.href} aria-current={on(n.href) ? "page" : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${on(n.href) ? "text-visited" : "text-ink-2"}`}>
        <Icon d={n.icon} />
        {n.label}
      </Link>
    </li>
  ));
}

function ActiveNavLinks({ variant }: { variant: "top" | "bottom" }) {
  const path = usePathname();
  return <NavLinks variant={variant} active={(href) => (href === "/" ? path === "/" : path.startsWith(href))} />;
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const setShareOpen = useUi((s) => s.setShareOpen);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  useEffect(() => {
    initAnalytics();
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <>
      <a href="#main" className="sr-only-focusable fixed top-2 left-2 z-[60] rounded bg-ink px-3 py-2 text-paper">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-3 px-[max(4vw,16px)]">
          <Link href="/" className="flex items-center gap-2" aria-label="Stamped home">
            <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
              <circle cx="16" cy="16" r="13" fill="none" stroke="var(--visited)" strokeWidth="2.5" />
              <circle cx="16" cy="16" r="9.5" fill="none" stroke="var(--visited)" strokeWidth="1.2" />
              <path d="M10 17.5l4 3.5 8-9" fill="none" stroke="var(--visited)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-display text-2xl font-bold tracking-wide">STAMPED</span>
          </Link>
          <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
            <Suspense fallback={<NavLinks variant="top" />}>
              <ActiveNavLinks variant="top" />
            </Suspense>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <SyncBadge />
            <Counter />
            <button type="button" className="btn btn-quiet hidden sm:inline-flex" onClick={() => setShareOpen(true)}>
              Share
            </button>
            <button type="button" className="btn btn-quiet" aria-expanded={moreOpen} aria-controls="more-menu" onClick={() => setMoreOpen((v) => !v)}>
              More
            </button>
          </div>
        </div>
        {moreOpen && (
          <nav id="more-menu" aria-label="More" className="border-t border-line bg-card">
            <ul className="mx-auto grid max-w-[1240px] grid-cols-2 gap-1 px-[max(4vw,16px)] py-3 sm:grid-cols-3 lg:grid-cols-4">
              {MORE.map((m) => (
                <li key={m.href}>
                  <Link href={m.href} onClick={() => setMoreOpen(false)} className="block rounded-lg px-3 py-2.5 font-medium hover:bg-paper-2">
                    {m.label}
                  </Link>
                </li>
              ))}
              <li className="sm:hidden">
                <button type="button" className="block w-full rounded-lg px-3 py-2.5 text-left font-medium hover:bg-paper-2" onClick={() => (setMoreOpen(false), setShareOpen(true))}>
                  Share my map
                </button>
              </li>
            </ul>
          </nav>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-[max(4vw,16px)] pt-6 pb-28 lg:pb-12">
        {children}
      </main>
      <footer className="hidden border-t border-line py-6 text-sm text-ink-2 lg:block">
        <div className="mx-auto flex max-w-[1240px] flex-wrap gap-x-6 gap-y-2 px-[max(4vw,16px)]">
          <span>Stamped · count the countries you&apos;ve been to</span>
          <Link href="/countries" className="hover:underline">Country guide</Link>
          <Link href="/about" className="hover:underline">About</Link>
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:underline">Terms</Link>
          <a href="https://github.com/spencertownley-sys/stamped" className="hover:underline">Source code</a>
        </div>
      </footer>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="grid grid-cols-6">
          <Suspense fallback={<NavLinks variant="bottom" />}>
            <ActiveNavLinks variant="bottom" />
          </Suspense>
        </ul>
      </nav>
      <PlaceSheet />
      <ShareDialog />
    </>
  );
}
