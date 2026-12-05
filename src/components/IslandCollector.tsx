"use client";
import { useHydrated, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { BY_ID, TERRITORIES } from "@/lib/places";
import { microstateProgress } from "@/lib/stats";
import { PageTitle, ProgressBar } from "./ui";
import Stamp from "./Stamp";

export default function IslandCollector() {
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const open = useUi((s) => s.open);
  const groups = microstateProgress(hydrated ? entries : {});
  const total = groups.reduce((s, g) => s + g.ids.length, 0);
  const have = groups.reduce((s, g) => s + g.been.length, 0);
  const islands = TERRITORIES.filter((p) => p.continent !== "Antarctica" && p.area < 30000);
  const islandsHave = hydrated ? islands.filter((p) => entries[p.id]?.s === "visited" || entries[p.id]?.s === "lived").length : 0;

  return (
    <div className="grid gap-5">
      <PageTitle title="Island and microstate collector">
        <p className="font-display tnum text-4xl font-bold text-visited">
          {have}
          <span className="text-2xl text-ink-2">/{total}</span>
        </p>
      </PageTitle>
      <p className="-mt-3 max-w-2xl text-ink-2">The smallest countries are the hardest stamps to collect: a few flights a week, long ferries, or simply easy to skip. Here is your set.</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {groups.map((g) => (
          <section key={g.group} className="paper-card p-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-2xl font-bold">{g.group}</h2>
              <span className="tnum text-ink-2">
                {g.been.length}/{g.ids.length}
              </span>
            </div>
            <div className="mt-2">
              <ProgressBar value={g.been.length} max={g.ids.length} label={`${g.group} collected`} />
            </div>
            <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {g.ids.map((id) => {
                const p = BY_ID.get(id)!;
                const got = g.been.includes(id);
                return (
                  <li key={id}>
                    <button type="button" onClick={() => open(id)} className="grid w-full place-items-center rounded-lg p-1 text-center" aria-label={`${p.name}${got ? ", collected" : ", not yet"}`}>
                      {got ? (
                        <Stamp place={p} entry={entries[id]} size={84} />
                      ) : (
                        <span className="grid h-[84px] w-[84px] place-items-center rounded-full border-2 border-dashed border-line text-3xl opacity-60 grayscale">{p.flag}</span>
                      )}
                      {/* Dimmed with ink-2 rather than opacity so the name keeps 4.5:1 contrast. */}
                      <span className={`mt-1 text-xs font-medium ${got ? "" : "text-ink-2"}`}>{p.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <section className="paper-card p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-2xl font-bold">Island territories</h2>
          <span className="tnum text-ink-2">
            {islandsHave}/{islands.length}
          </span>
        </div>
        <p className="text-sm text-ink-2">Counted separately from the 195 countries.</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {islands.map((p) => {
            const got = hydrated && (entries[p.id]?.s === "visited" || entries[p.id]?.s === "lived");
            return (
              <li key={p.id}>
                <button type="button" onClick={() => open(p.id)} className={`rounded-full border-2 px-3 py-1.5 text-sm font-medium ${got ? "border-visited bg-visited text-on-accent" : "border-line"}`}>
                  {p.flag} {p.name}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
