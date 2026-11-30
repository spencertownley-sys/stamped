"use client";
import Link from "next/link";
import { useState } from "react";
import { useHydrated, useMediaQuery, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { PLACES } from "@/lib/places";
import Stamp from "./Stamp";
import { Empty, PageTitle } from "./ui";

const PER_PAGE = 6;

export default function PassportBook() {
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const name = useStore((s) => s.settings.name);
  const showSub = useStore((s) => s.settings.showSubnational);
  const open = useUi((s) => s.open);
  const wide = useMediaQuery("(min-width: 900px)");
  const [spread, setSpread] = useState(0);
  const stamps = hydrated
    ? PLACES.filter((p) => (entries[p.id]?.s === "visited" || entries[p.id]?.s === "lived") && (showSub || (p.kind !== "state" && p.kind !== "province"))).sort((a, b) => (entries[a.id]?.y ?? 9999) - (entries[b.id]?.y ?? 9999) || a.name.localeCompare(b.name))
    : [];
  const pages: (typeof stamps)[] = [];
  for (let i = 0; i < stamps.length; i += PER_PAGE) pages.push(stamps.slice(i, i + PER_PAGE));
  const perSpread = wide ? 2 : 1;
  const spreads = Math.max(1, Math.ceil(pages.length / perSpread));
  const cur = Math.min(spread, spreads - 1);
  const shown = pages.slice(cur * perSpread, cur * perSpread + perSpread);

  return (
    <div>
      <PageTitle title="Passport">
        <p className="text-ink-2">Every place you&apos;ve been, stamped in the order you first went.</p>
      </PageTitle>
      {hydrated && !stamps.length ? (
        <Empty title="No stamps yet">
          Mark a country as visited on the <Link className="text-want underline" href="/">map</Link> or <Link className="text-want underline" href="/list">list</Link> and its entry stamp appears here.
        </Empty>
      ) : (
        <>
          <div className="rounded-2xl bg-cover p-3 shadow-xl sm:p-4">
            <div className="flex items-center justify-between px-2 pb-3 text-[#f3e3c3]">
              <span className="font-display text-xl font-bold tracking-widest">PASSPORT · {name ? name.toUpperCase() : "TRAVELLER"}</span>
              <span className="stamp-text tnum text-sm">{stamps.length} entries</span>
            </div>
            <div className={`grid gap-1 ${perSpread === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
              {(shown.length ? shown : [[]]).map((pg, i) => (
                <section key={i} aria-label={`Page ${cur * perSpread + i + 1}`} className="guilloche relative min-h-[520px] rounded-lg bg-paper p-4">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {pg.map((p) => (
                      <button key={p.id} type="button" onClick={() => open(p.id)} className="grid place-items-center rounded-lg p-1 hover:bg-paper-2" aria-label={`${p.name}${entries[p.id]?.y ? `, first visit ${entries[p.id]?.y}` : ""}`}>
                        <Stamp place={p} entry={entries[p.id]} size={128} />
                      </button>
                    ))}
                  </div>
                  <span className="stamp-text absolute right-4 bottom-3 text-xs text-ink-2">{cur * perSpread + i + 1}</span>
                </section>
              ))}
            </div>
          </div>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button type="button" className="btn btn-quiet" disabled={cur === 0} onClick={() => setSpread(cur - 1)}>
              ← Previous
            </button>
            <span className="tnum text-ink-2">
              {cur + 1} / {spreads}
            </span>
            <button type="button" className="btn btn-quiet" disabled={cur >= spreads - 1} onClick={() => setSpread(cur + 1)}>
              Next →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
