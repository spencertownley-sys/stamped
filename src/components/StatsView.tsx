"use client";
import Link from "next/link";
import { useHydrated, useToday, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { COUNTRIES, COUNTRY_TOTAL } from "@/lib/places";
import { antipodeInfo, badges, byContinent, farthest, goalPace, landArea, rarity, suggestions, totals, RARITY_LABEL } from "@/lib/stats";
import { fmtCoord, fmtKm } from "@/lib/geo";
import { emptyData } from "@/lib/store";
import { PageTitle, ProgressBar } from "./ui";

function HomePicker() {
  const home = useStore((s) => s.settings.home);
  const setSettings = useStore((s) => s.setSettings);
  return (
    <label className="grid gap-1">
      <span className="label">Home country</span>
      <select className="field" value={home ?? ""} onChange={(e) => setSettings({ home: e.target.value || undefined })}>
        <option value="">Choose…</option>
        {COUNTRIES.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function StatsView() {
  const hydrated = useHydrated();
  const state = useStore();
  const data = hydrated ? state : { ...emptyData(), ...state, entries: {} };
  const open = useUi((s) => s.open);
  const today = useToday();
  if (!hydrated || !today) return <PageTitle title="Your travel stats" />;
  const t = totals(data.entries);
  const area = landArea(data.entries);
  const rar = rarity(data.entries);
  const conts = byContinent(data.entries);
  const far = farthest(data.entries, data.settings.home);
  const anti = antipodeInfo(data.entries, data.settings.home);
  const pace = goalPace(data, today);
  const list = badges(data);
  const earned = list.filter((b) => b.earned);
  const sugg = suggestions(data.entries, today.getMonth() + 1, 6);
  const goal = data.settings.goal;

  const figures = [
    { v: `${t.countries}`, l: `of ${COUNTRY_TOTAL} countries`, s: `${t.pct.toFixed(1)}% of the world` },
    { v: `${area.pct.toFixed(1)}%`, l: "of Earth's land", s: `${Math.round(area.km2 / 1000).toLocaleString("en-US")}k km²` },
    { v: `${rar.score}`, l: "rarity score", s: rar.rarest ? `Rarest: ${rar.rarest.name}` : "Rare places score more" },
  ];
  if (data.settings.showTerritories) figures.splice(1, 0, { v: `${t.territories}`, l: "territories and islands", s: "counted separately" });
  if (data.settings.showSubnational) figures.push({ v: `${t.states}`, l: "US states and DC", s: `${t.provinces} of 13 provinces` });

  return (
    <div className="grid gap-6">
      <PageTitle title="Your travel stats" />
      <section className="grid grid-cols-[repeat(auto-fit,minmax(10.5em,1fr))] gap-3" aria-label="Key figures">
        {figures.map((f) => (
          <div key={f.l} className="paper-card p-4">
            <p className="font-display tnum text-5xl font-bold text-visited">{f.v}</p>
            <p className="font-semibold">{f.l}</p>
            <p className="text-sm text-ink-2">{f.s}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="paper-card p-5">
          <h2 className="text-2xl font-bold">By continent</h2>
          <ul className="mt-4 grid gap-3">
            {conts.map((c) => (
              <li key={c.continent} className="grid grid-cols-[8.5em_minmax(0,1fr)_auto] items-center gap-3">
                <span className="font-medium">{c.continent}</span>
                <ProgressBar value={c.been} max={c.total} label={`${c.continent}: ${c.been} of ${c.total}`} />
                <span className="tnum text-sm whitespace-nowrap text-ink-2">
                  {c.been}/{c.total}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="paper-card p-5">
          <h2 className="text-2xl font-bold">Goal</h2>
          <GoalEditor />
          {pace && goal && (
            <div className="mt-4">
              <ProgressBar value={pace.have} max={goal.count} color="var(--lived)" label="Goal progress" />
              <p className="mt-2">
                {pace.done ? (
                  <b>Reached. Time for a bigger goal?</b>
                ) : (
                  <>
                    <b className="tnum">{pace.left}</b> to go by {goal.year}: about <b className="tnum">{pace.perYear.toFixed(1)}</b> new countries a year.
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="paper-card p-5">
          <h2 className="text-2xl font-bold">Farthest from home</h2>
          <div className="mt-3 max-w-xs">
            <HomePicker />
          </div>
          {far ? (
            <p className="mt-4 text-lg">
              <button type="button" className="font-bold text-want underline" onClick={() => open(far.place.id)}>
                {far.place.name}
              </button>{" "}
              is your farthest place, <b className="tnum">{fmtKm(far.km)}</b> from {data.settings.home && COUNTRIES.find((c) => c.id === data.settings.home)?.name} (centre to centre).
            </p>
          ) : (
            <p className="mt-4 text-ink-2">{data.settings.home ? "Mark somewhere you've been to see how far it is." : "Choose your home country."}</p>
          )}
        </div>
        <div className="paper-card p-5">
          <h2 className="text-2xl font-bold">Your antipode</h2>
          {anti ? (
            <div className="mt-3 grid gap-2">
              <p>
                The exact opposite side of the planet from the middle of {anti.home.name} is <b>{fmtCoord(anti.point)}</b>, about {fmtKm(anti.nearest.km)} from <b>{anti.nearest.place.name}</b>.
              </p>
              <p className={anti.reached ? "font-semibold text-lived" : "text-ink-2"}>
                {anti.reached
                  ? `You've reached it: ${anti.closestBeen!.place.name} is within ${fmtKm(anti.closestBeen!.km)} of your antipode.`
                  : anti.closestBeen
                    ? `Closest you've been: ${anti.closestBeen.place.name}, ${fmtKm(anti.closestBeen.km)} away.`
                    : "You haven't been near it yet."}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-ink-2">Choose your home country to find the far side of the world.</p>
          )}
        </div>
      </section>

      <section className="paper-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl font-bold">Badges</h2>
          <span className="text-ink-2">
            {earned.length} of {list.length} earned
          </span>
        </div>
        <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(13em,1fr))] gap-3">
          {[...earned, ...list.filter((b) => !b.earned)].map((b) => (
            <li key={b.id} className={`rounded-xl border-2 p-3 ${b.earned ? "border-gold bg-paper-2" : "border-dashed border-line"}`}>
              <p className={`stamp-text text-sm ${b.earned ? "text-gold" : "text-ink-2"}`}>{b.earned ? "Earned" : "Locked"}</p>
              <p className="font-bold">{b.name}</p>
              <p className="text-sm text-ink-2">{b.desc}</p>
              {!b.earned && b.progress && (
                <div className="mt-2 flex items-center gap-2">
                  <ProgressBar value={b.progress[0]} max={b.progress[1]} color="var(--gold)" label={`${b.name} progress`} />
                  <span className="tnum text-xs whitespace-nowrap text-ink-2">
                    {b.progress[0]}/{b.progress[1]}
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="paper-card p-5">
          <h2 className="text-2xl font-bold">Suggested next stamps</h2>
          <ul className="mt-3 grid gap-1">
            {sugg.map((s) => (
              <li key={s.place.id}>
                <button type="button" className="flex w-full items-start gap-3 rounded-lg p-2 text-left hover:bg-paper-2" onClick={() => open(s.place.id)}>
                  <span className="text-2xl" aria-hidden>{s.place.flag}</span>
                  <span>
                    <b>{s.place.name}</b>
                    <span className="block text-sm text-ink-2">{s.reasons.join(" · ")}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="paper-card p-5">
          <h2 className="text-2xl font-bold">Rarity</h2>
          <p className="mt-2 text-[15px] text-ink-2">Each place scores by how few international visitors it gets (approximate yearly arrivals): very popular 1 point, popular 2, moderate 4, rarely visited 8, very rarely visited 16.</p>
          <p className="mt-3">
            Your score is <b className="tnum">{rar.score}</b>
            {rar.rarest ? (
              <>
                , and your rarest stamp is <b>{rar.rarest.name}</b> ({RARITY_LABEL[rar.rarest.rarity].toLowerCase()}).
              </>
            ) : (
              "."
            )}
          </p>
          <p className="mt-3">
            <Link className="font-semibold text-want underline" href="/islands">
              Island and microstate collector
            </Link>{" "}
            tracks the hardest stamps to get.
          </p>
        </div>
      </section>
    </div>
  );
}

function GoalEditor() {
  const goal = useStore((s) => s.settings.goal);
  const setSettings = useStore((s) => s.setSettings);
  const year = (useToday() ?? new Date(2026, 0)).getFullYear();
  return (
    <form
      className="mt-3 flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const count = Number(f.get("count"));
        const y = Number(f.get("year"));
        if (count > 0 && y >= year) setSettings({ goal: { count: Math.min(count, COUNTRY_TOTAL), year: y } });
      }}
    >
      <label className="grid gap-1">
        <span className="label">Countries</span>
        <input name="count" className="field tnum w-28" type="number" min={1} max={COUNTRY_TOTAL} defaultValue={goal?.count ?? 50} />
      </label>
      <label className="grid gap-1">
        <span className="label">By year</span>
        <input name="year" className="field tnum w-28" type="number" min={year} max={year + 80} defaultValue={goal?.year ?? year + 5} />
      </label>
      <button className="btn" type="submit">
        {goal ? "Update goal" : "Set goal"}
      </button>
      {goal && (
        <button type="button" className="btn btn-quiet" onClick={() => setSettings({ goal: undefined })}>
          Clear
        </button>
      )}
    </form>
  );
}
