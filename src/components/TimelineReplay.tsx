"use client";
import { useEffect, useMemo, useState } from "react";
import WorldMap from "./WorldMap";
import { Empty, PageTitle } from "./ui";
import { useHydrated, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { BY_ID } from "@/lib/places";
import { byYear } from "@/lib/stats";

export default function TimelineReplay() {
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const open = useUi((s) => s.open);
  const groups = useMemo(() => (hydrated ? byYear(entries) : []), [entries, hydrated]);
  const dated = groups.filter((g) => g.year !== null) as { year: number; ids: string[] }[];
  const undated = groups.find((g) => g.year === null)?.ids ?? [];
  const first = dated[0]?.year ?? 2000;
  const lastYear = Math.max(dated[dated.length - 1]?.year ?? first, first);
  const [year, setYear] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const cur = year ?? lastYear;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setYear((y) => {
        const next = (y ?? first - 1) + 1;
        if (next >= lastYear) {
          setPlaying(false);
          return lastYear;
        }
        return next;
      });
    }, 700);
    return () => clearInterval(id);
  }, [playing, first, lastYear]);

  const yearOf = useMemo(() => {
    const m = new Map<string, number>();
    for (const g of dated) for (const id of g.ids) m.set(id, g.year);
    return m;
  }, [dated]);
  const shown = dated.filter((g) => g.year <= cur);
  const countSoFar = shown.reduce((s, g) => s + g.ids.filter((id) => BY_ID.get(id)?.kind === "country").length, 0);
  const thisYear = dated.find((g) => g.year === cur)?.ids ?? [];
  const maxN = Math.max(1, ...dated.map((g) => g.ids.length));

  if (hydrated && !dated.length)
    return (
      <div>
        <PageTitle title="Timeline replay" />
        <Empty title="Add some years first">Open a country you&apos;ve visited and set the year of your first visit, or log a trip with dates. Then press play to watch your map fill in.</Empty>
      </div>
    );

  return (
    <div className="grid gap-5">
      <PageTitle title="Timeline replay">
        <p className="font-display tnum text-5xl font-bold text-visited">{cur}</p>
      </PageTitle>
      <div className="paper-card overflow-hidden">
        <WorldMap
          fill={(id) => {
            const y = yearOf.get(id);
            if (y === undefined || y > cur) return "var(--land)";
            return y === cur ? "var(--gold)" : entries[id]?.s === "lived" ? "var(--lived)" : "var(--visited)";
          }}
          onSelect={(id) => open(id)}
          zoomable={false}
          label={`Map of places visited by ${cur}`}
        />
        <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (!playing && cur >= lastYear) setYear(first - 1);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "Pause" : "▶ Play"}
          </button>
          <label className="grid gap-1">
            <span className="sr-only">Year</span>
            <input type="range" min={first} max={lastYear} value={cur} onChange={(e) => (setPlaying(false), setYear(Number(e.target.value)))} className="w-full accent-[var(--visited)]" />
          </label>
          <span className="tnum font-semibold whitespace-nowrap">{countSoFar} countries by {cur}</span>
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="paper-card p-4">
          <h2 className="text-2xl font-bold">New in {cur}</h2>
          {thisYear.length ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {thisYear.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => open(id)} className="rounded-full border border-line px-3 py-1.5 hover:bg-paper-2">
                    {BY_ID.get(id)?.flag} {BY_ID.get(id)?.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-ink-2">No new places this year.</p>
          )}
        </section>
        <section className="paper-card p-4">
          <h2 className="text-2xl font-bold">New places per year</h2>
          <div className="mt-3 flex h-32 items-end gap-[3px]" role="group" aria-label="Bar chart of new places by year">
            {Array.from({ length: lastYear - first + 1 }, (_, i) => first + i).map((y) => {
              const n = dated.find((g) => g.year === y)?.ids.length ?? 0;
              return (
                <button key={y} type="button" title={`${y}: ${n}`} aria-label={`${y}: ${n} new`} aria-pressed={y === cur} onClick={() => (setPlaying(false), setYear(y))} className="flex h-full flex-1 items-end">
                  {/* The whole column is the target (WCAG 2.5.8); the bar inside shows the count. */}
                  <span className="block w-full rounded-t" style={{ height: `${(n / maxN) * 100}%`, minHeight: 2, background: y === cur ? "var(--gold)" : y < cur ? "var(--visited)" : "var(--line)" }} />
                </button>
              );
            })}
          </div>
          <div className="mt-1 flex justify-between text-xs text-ink-2">
            <span>{first}</span>
            <span>{lastYear}</span>
          </div>
        </section>
      </div>
      {undated.length > 0 && (
        <section className="paper-card p-4">
          <h2 className="text-xl font-bold">No year yet ({undated.length})</h2>
          <p className="text-sm text-ink-2">Tap one to add the year you first went.</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {undated.map((id) => (
              <li key={id}>
                <button type="button" onClick={() => open(id)} className="rounded-full border border-dashed border-line px-3 py-1.5 hover:bg-paper-2">
                  {BY_ID.get(id)?.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
