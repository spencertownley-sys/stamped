"use client";
import Link from "next/link";
import WorldMap, { statusFill } from "./WorldMap";
import { ProgressBar } from "./ui";
import { COUNTRY_TOTAL } from "@/lib/places";
import { byContinent, landArea, totals } from "@/lib/stats";
import type { Entry } from "@/lib/types";

/** Read-only map and headline stats for someone else's record (share link or public profile). */
export default function SharedView({ name, entries, compareHref }: { name?: string; entries: Record<string, Entry>; compareHref?: string }) {
  const t = totals(entries);
  const area = landArea(entries);
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="stamp-text text-sm text-ink-2">{name ? `${name}'s travel record` : "A shared travel record"}</p>
          <h1 className="text-[clamp(34px,5vw,52px)] font-bold">
            <span className="tnum text-visited">{t.countries}</span> of {COUNTRY_TOTAL} countries
          </h1>
          <p className="text-ink-2">
            {t.pct.toFixed(1)}% of the world · {area.pct.toFixed(1)}% of Earth&apos;s land{t.territories ? ` · ${t.territories} territories` : ""}
            {t.states ? ` · ${t.states} US states` : ""}
            {t.provinces ? ` · ${t.provinces} provinces` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {compareHref && (
            <Link href={compareHref} className="btn btn-primary">
              Compare with my map
            </Link>
          )}
          <Link href="/" className="btn">
            Start my own map
          </Link>
        </div>
      </div>
      <div className="paper-card overflow-hidden">
        <WorldMap fill={(id) => statusFill(entries[id])} showSubnational={t.states + t.provinces > 0} label={`Map of ${name ?? "this traveller"}'s visited countries`} />
      </div>
      <section className="paper-card p-5">
        <h2 className="text-2xl font-bold">By continent</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {byContinent(entries).map((c) => (
            <li key={c.continent} className="grid grid-cols-[8.5em_minmax(0,1fr)_auto] items-center gap-3">
              <span>{c.continent}</span>
              <ProgressBar value={c.been} max={c.total} label={c.continent} />
              <span className="tnum text-sm text-ink-2">
                {c.been}/{c.total}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
