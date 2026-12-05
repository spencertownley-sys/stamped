"use client";
import { useMemo, useState } from "react";
import { CONTINENTS, COUNTRIES, TERRITORIES, US_STATES, CA_PROVINCES, flagOf } from "@/lib/places";
import { useHydrated, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { rovingKeyDown } from "@/lib/a11y";
import type { Place, Status } from "@/lib/types";
import { PageTitle, ProgressBar, STATUS_META } from "./ui";

type Scope = "countries" | "territories" | "states" | "provinces";
type Filter = "all" | "been" | "want" | "none";

const SCOPES: { id: Scope; label: string; list: Place[] }[] = [
  { id: "countries", label: "Countries", list: COUNTRIES },
  { id: "territories", label: "Territories and islands", list: TERRITORIES },
  { id: "states", label: "US states", list: US_STATES },
  { id: "provinces", label: "Canadian provinces", list: CA_PROVINCES },
];

function Row({ p }: { p: Place }) {
  const s = useStore((st) => st.entries[p.id]?.s);
  const y = useStore((st) => st.entries[p.id]?.y);
  const setStatus = useStore((st) => st.setStatus);
  const open = useUi((st) => st.open);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-2.5 last:border-0">
      <span className="text-2xl" aria-hidden>
        {flagOf(p)}
      </span>
      <button type="button" className="min-h-11 flex-1 text-left" onClick={() => open(p.id)}>
        <span className="block font-semibold">{p.name}</span>
        <span className="block text-sm text-ink-2">
          {s ? STATUS_META[s].label : "Not yet"}
          {y ? ` · ${y}` : ""}
        </span>
      </button>
      <div role="group" aria-label={`Status for ${p.name}`} className="flex gap-1">
        {(Object.keys(STATUS_META) as Status[]).map((k) => {
          const on = s === k;
          const short = k === "visited" ? "Been" : k === "want" ? "Want" : "Lived";
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              aria-label={`${STATUS_META[k].label}: ${p.name}`}
              onClick={() => setStatus(p.id, on ? null : k)}
              className="min-h-11 rounded-full border-2 px-3 text-sm font-semibold"
              style={{ borderColor: STATUS_META[k].color, background: on ? STATUS_META[k].color : "transparent", color: on ? "var(--on-accent)" : STATUS_META[k].color }}
            >
              {short}
            </button>
          );
        })}
      </div>
    </li>
  );
}

export default function PlaceList() {
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const showTerritories = useStore((s) => s.settings.showTerritories);
  const [scope, setScope] = useState<Scope>("countries");
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const list = SCOPES.find((s) => s.id === scope)!.list;

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const match = (p: Place) => {
      const s = hydrated ? entries[p.id]?.s : undefined;
      if (filter === "been" && s !== "visited" && s !== "lived") return false;
      if (filter === "want" && s !== "want") return false;
      if (filter === "none" && s) return false;
      return !term || p.name.toLowerCase().includes(term) || p.capital?.toLowerCase().includes(term);
    };
    const keyOf = (p: Place) => (scope === "states" || scope === "provinces" ? p.subregion : p.continent);
    const keys = scope === "states" || scope === "provinces" ? [list[0]?.subregion] : CONTINENTS;
    return keys
      .map((k) => {
        const all = list.filter((p) => keyOf(p) === k);
        return { key: k as string, all, shown: all.filter(match) };
      })
      .filter((g) => g.all.length);
  }, [list, scope, filter, q, entries, hydrated]);

  const beenIn = (ps: Place[]) => (hydrated ? ps.filter((p) => entries[p.id]?.s === "visited" || entries[p.id]?.s === "lived").length : 0);

  return (
    <div>
      <PageTitle title="Tick them off">
        <p className="text-ink-2">Tap Been, Want or Lived. Tap a name for year, visits, rating and notes.</p>
      </PageTitle>
      <div className="sticky top-14 z-20 -mx-[max(4vw,16px)] grid gap-3 border-b border-line bg-paper/95 px-[max(4vw,16px)] py-3 backdrop-blur">
        <div role="tablist" aria-label="What to count" className="flex gap-1 overflow-x-auto" onKeyDown={rovingKeyDown("tab")}>
          {SCOPES.filter((s) => s.id !== "territories" || showTerritories || scope === "territories").map((s) => (
            <button key={s.id} id={`scope-tab-${s.id}`} role="tab" type="button" aria-selected={scope === s.id} aria-controls="scope-panel" tabIndex={scope === s.id ? 0 : -1} onClick={() => setScope(s.id)} className={`shrink-0 rounded-lg px-3 py-2 font-semibold ${scope === s.id ? "bg-ink text-paper" : "hover:bg-paper-2"}`}>
              {s.label} <span className="tnum text-sm opacity-75">{beenIn(s.list)}/{s.list.length}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="min-w-[200px] flex-1">
            <span className="sr-only">Search</span>
            <input className="field" type="search" placeholder="Search by name or capital" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <label>
            <span className="sr-only">Show</span>
            <select className="field" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
              <option value="all">Show all</option>
              <option value="been">Been</option>
              <option value="want">Want to go</option>
              <option value="none">Not yet</option>
            </select>
          </label>
        </div>
      </div>
      <div id="scope-panel" role="tabpanel" aria-labelledby={`scope-tab-${scope}`} className="mt-4 grid gap-5 lg:grid-cols-2">
        {groups.map((g) => (
          <section key={g.key} className="paper-card p-4" aria-labelledby={`g-${g.key}`}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 id={`g-${g.key}`} className="text-2xl font-bold">
                {g.key}
              </h2>
              <span className="tnum text-sm text-ink-2">
                {beenIn(g.all)} of {g.all.length}
              </span>
            </div>
            <div className="mt-2">
              <ProgressBar value={beenIn(g.all)} max={g.all.length} label={`${g.key} progress`} />
            </div>
            {g.shown.length ? (
              <ul className="mt-2">
                {g.shown.map((p) => (
                  <Row key={p.id} p={p} />
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-ink-2">Nothing matches here.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
