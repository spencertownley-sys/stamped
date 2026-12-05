"use client";
import { useState } from "react";
import { useHydrated, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { CONTINENTS, COUNTRIES } from "@/lib/places";
import { dishesTried } from "@/lib/stats";
import { rovingKeyDown } from "@/lib/a11y";
import { PageTitle, ProgressBar } from "./ui";

export default function FoodPassport() {
  const hydrated = useHydrated();
  const data = useStore();
  const toggleDish = useStore((s) => s.toggleDish);
  const open = useUi((s) => s.open);
  const [scope, setScope] = useState<"been" | "all">("all");
  const tried = new Set(hydrated ? dishesTried(data) : []);
  const been = (id: string) => data.entries[id]?.s === "visited" || data.entries[id]?.s === "lived";
  const list = COUNTRIES.filter((p) => p.dish && (scope === "all" || (hydrated && been(p.id))));

  return (
    <div className="grid gap-5">
      <PageTitle title="Food passport">
        <div className="flex items-center gap-3">
          <span className="font-display tnum text-4xl font-bold text-visited">{tried.size}</span>
          <span className="text-ink-2">of {COUNTRIES.length} dishes tried</span>
        </div>
      </PageTitle>
      <p className="-mt-3 max-w-2xl text-ink-2">One signature dish for every country. Tick it when you&apos;ve tried it, whether that was in the country or at a restaurant down the road.</p>
      <div role="tablist" aria-label="Which dishes to show" className="flex gap-1" onKeyDown={rovingKeyDown("tab")}>
        <button id="food-tab-all" role="tab" type="button" aria-selected={scope === "all"} aria-controls="food-panel" tabIndex={scope === "all" ? 0 : -1} onClick={() => setScope("all")} className={`rounded-lg px-3 py-2 font-semibold ${scope === "all" ? "bg-ink text-paper" : "hover:bg-paper-2"}`}>
          Every country
        </button>
        <button id="food-tab-been" role="tab" type="button" aria-selected={scope === "been"} aria-controls="food-panel" tabIndex={scope === "been" ? 0 : -1} onClick={() => setScope("been")} className={`rounded-lg px-3 py-2 font-semibold ${scope === "been" ? "bg-ink text-paper" : "hover:bg-paper-2"}`}>
          Places I&apos;ve been
        </button>
      </div>
      <div id="food-panel" role="tabpanel" aria-labelledby={`food-tab-${scope}`} className="grid gap-5">
        {CONTINENTS.filter((c) => c !== "Antarctica").map((c) => {
          const items = list.filter((p) => p.continent === c);
          if (!items.length) return null;
          const n = items.filter((p) => tried.has(p.id)).length;
          return (
            <section key={c} className="paper-card p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-2xl font-bold">{c}</h2>
                <span className="tnum text-sm text-ink-2">
                  {n}/{items.length}
                </span>
              </div>
              <div className="mt-2">
                <ProgressBar value={n} max={items.length} color="var(--gold)" label={`${c} dishes tried`} />
              </div>
              <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((p) => (
                  <li key={p.id} className="flex items-start gap-3 border-b border-line py-2.5">
                    <input id={`dish-${p.id}`} type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[var(--gold)]" checked={tried.has(p.id)} onChange={() => toggleDish(p.id)} />
                    <label htmlFor={`dish-${p.id}`} className="flex-1">
                      <b className="block">{p.dish}</b>
                      <span className="block text-sm text-ink-2">{p.dishNote}</span>
                    </label>
                    <button type="button" onClick={() => open(p.id)} className="shrink-0 text-xl" aria-label={`Open ${p.name}`} title={p.name}>
                      {p.flag}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
