"use client";
import { useState } from "react";
import { useHydrated, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { yearInReview, yearsWithVisits } from "@/lib/stats";
import { fmtKm } from "@/lib/geo";
import Stamp from "./Stamp";
import { Empty, PageTitle } from "./ui";

export default function YearInReview() {
  const hydrated = useHydrated();
  const data = useStore();
  const setShareOpen = useUi((s) => s.setShareOpen);
  const years = hydrated ? yearsWithVisits(data.entries) : [];
  const [picked, setPicked] = useState<number | null>(null);
  const year = picked ?? years[years.length - 1];

  if (!hydrated) return null;
  if (!years.length)
    return (
      <div>
        <PageTitle title="Year in review" />
        <Empty title="Nothing to review yet">Add the year of your first visit to a few places, or log a trip with dates, and your year in stamps appears here.</Empty>
      </div>
    );

  const r = yearInReview(data, year);
  const cards: { k: string; big: string; small: string; body?: React.ReactNode; color: string }[] = [
    { k: "new", big: String(r.newCountries), small: r.newCountries === 1 ? "new country" : "new countries", body: r.places.length > r.newCountries ? <p>plus {r.places.length - r.newCountries} territories and islands</p> : null, color: "var(--visited)" },
    { k: "total", big: String(r.before + r.newCountries), small: "countries by the end of the year", body: <p>up from {r.before} before {year}</p>, color: "var(--ink)" },
    { k: "cont", big: String(r.conts.length), small: r.conts.length === 1 ? "continent" : "continents", body: <p>{r.conts.join(", ")}</p>, color: "var(--lived)" },
  ];
  if (r.far) cards.push({ k: "far", big: fmtKm(r.farKm), small: "farthest from home", body: <p>{r.far.name}</p>, color: "var(--want)" });
  if (r.rarest) cards.push({ k: "rare", big: r.rarest.name, small: "rarest stamp of the year", body: <Stamp place={r.rarest} entry={data.entries[r.rarest.id]} size={110} />, color: "var(--violet)" });
  if (r.topRated) cards.push({ k: "top", big: r.topRated.name, small: "your top-rated place", body: <p className="text-2xl text-gold">{"★".repeat(data.entries[r.topRated.id]?.r ?? 0)}</p>, color: "var(--gold)" });
  if (r.trips.length) cards.push({ k: "trips", big: String(r.trips.length), small: r.trips.length === 1 ? "trip logged" : "trips logged", body: <p>{r.trips.map((t) => t.name).join(", ")}</p>, color: "var(--visited)" });

  return (
    <div className="grid gap-5">
      <PageTitle title={`${year} in stamps`}>
        <label className="flex items-center gap-2">
          <span className="label">Year</span>
          <select className="field w-auto" value={year} onChange={(e) => setPicked(Number(e.target.value))}>
            {[...years].reverse().map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      </PageTitle>
      <ol className="-mx-[max(4vw,16px)] flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(4vw,16px)] pb-4" aria-label={`Your ${year} story`} tabIndex={0}>
        {cards.map((c, i) => (
          <li key={c.k} className="paper-card guilloche flex h-[440px] w-[min(78vw,300px)] shrink-0 snap-center flex-col justify-between p-6">
            <span className="stamp-text text-sm text-ink-2">
              {year} · {i + 1}/{cards.length}
            </span>
            <div>
              <p className="font-display text-[clamp(40px,7vw,64px)] leading-none font-bold break-words" style={{ color: c.color }}>
                {c.big}
              </p>
              <p className="mt-2 text-xl font-semibold">{c.small}</p>
            </div>
            <div className="text-[15px] text-ink-2">{c.body}</div>
          </li>
        ))}
      </ol>
      <section className="paper-card p-4">
        <h2 className="text-2xl font-bold">Places first visited in {year}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {r.places.map((p) => (
            <Stamp key={p.id} place={p} entry={data.entries[p.id]} size={104} />
          ))}
        </div>
      </section>
      <div>
        <button type="button" className="btn btn-primary" onClick={() => setShareOpen(true)}>
          Share my map
        </button>
      </div>
    </div>
  );
}
