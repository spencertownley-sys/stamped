"use client";
import Link from "next/link";
import { useState } from "react";
import WorldMap, { statusFill } from "./WorldMap";
import { PlaceSearch, ProgressBar } from "./ui";
import { useHydrated, useToday, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { COUNTRY_TOTAL, BY_ID } from "@/lib/places";
import { landArea, suggestions, totals } from "@/lib/stats";
import { track } from "@/lib/analytics";

export default function MapHome() {
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const cycle = useStore((s) => s.cycle);
  const markVisited = useStore((s) => s.markVisited);
  const open = useUi((s) => s.open);
  const [scratch, setScratch] = useState(false);
  const [focusId, setFocusId] = useState<string>();
  const e = hydrated ? entries : {};
  const t = totals(e);
  const area = landArea(e);
  const today = useToday();
  const sugg = hydrated && today ? suggestions(e, today.getMonth() + 1, 4) : [];

  const select = (id: string) => {
    if (settings.quickTap) {
      cycle(id);
      track("mark", { mode: "map-quick" });
    } else open(id);
  };

  return (
    <div className="grid gap-5">
      <section className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div>
          <h1 className="text-[clamp(34px,5vw,52px)] font-bold">
            {hydrated && t.countries > 0 ? (
              <>
                <span className="tnum text-visited">{t.countries}</span> of {COUNTRY_TOTAL} countries
              </>
            ) : (
              "Where have you been?"
            )}
          </h1>
          <p className="mt-1 text-ink-2">
            {hydrated && t.countries > 0
              ? [`${t.pct.toFixed(1)}% of the world`, `${area.pct.toFixed(1)}% of Earth's land`, t.territories ? `${t.territories} territories` : "", settings.showSubnational ? `${t.states} states, ${t.provinces} provinces` : ""].filter(Boolean).join(" · ")
              : "Tap the countries and islands you've visited. Everything saves on this device, no sign-up needed."}
          </p>
          <div className="mt-3 max-w-md">
            <ProgressBar value={t.countries} max={COUNTRY_TOTAL} label="Countries visited" />
          </div>
        </div>
        <div className="w-full md:w-80">
          <PlaceSearch
            onPick={(p) => {
              setFocusId(p.id);
              open(p.id);
            }}
          />
        </div>
      </section>

      <section aria-label="Map" className="paper-card overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-3 py-2 text-sm">
          <label className="flex min-h-9 items-center gap-2">
            <input type="checkbox" className="h-5 w-5 accent-[var(--visited)]" checked={settings.quickTap} onChange={(ev) => setSettings({ quickTap: ev.target.checked })} />
            Quick tap <span className="hidden text-ink-2 sm:inline">(tap cycles status)</span>
          </label>
          <label className="flex min-h-9 items-center gap-2">
            <input type="checkbox" className="h-5 w-5 accent-[var(--gold)]" checked={scratch} onChange={(ev) => setScratch(ev.target.checked)} />
            Scratch-off <span className="hidden text-ink-2 sm:inline">(rub to reveal)</span>
          </label>
          <label className="flex min-h-9 items-center gap-2">
            <input type="checkbox" className="h-5 w-5 accent-[var(--want)]" checked={settings.showSubnational} onChange={(ev) => setSettings({ showSubnational: ev.target.checked })} />
            <span className="sm:hidden">US states, CA provinces</span>
            <span className="hidden sm:inline">US states and Canadian provinces</span>
          </label>
          <ul className="ml-auto flex flex-wrap gap-3 text-ink-2" aria-label="Legend">
            <li className="flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded-sm bg-visited" />Visited</li>
            <li className="flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded-sm bg-lived" />Lived</li>
            <li className="flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded-sm border-2 border-want" />Want to go</li>
          </ul>
        </div>
        <WorldMap
          fill={(id) => statusFill(e[id])}
          onSelect={select}
          scratch={scratch}
          onScratch={(id) => {
            if (!BY_ID.has(id)) return;
            markVisited(id);
          }}
          showSubnational={settings.showSubnational}
          showTerritories={settings.showTerritories}
          focusId={focusId}
          label={`World map. ${t.countries} countries visited. Use the search box or the list view to mark places with a keyboard.`}
        />
        {scratch && <p className="border-t border-line px-3 py-2 text-sm text-ink-2">Drag across the gold foil to scratch off places you&apos;ve been. Turn scratch-off off to zoom and pan again.</p>}
      </section>

      <section className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="paper-card p-4">
          <h2 className="text-2xl font-bold">Where next?</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {sugg.map((s) => (
              <li key={s.place.id}>
                <button type="button" onClick={() => open(s.place.id)} className="flex w-full items-start gap-3 rounded-lg p-2 text-left hover:bg-paper-2">
                  <span className="text-2xl" aria-hidden>{s.place.flag}</span>
                  <span>
                    <b className="block">{s.place.name}</b>
                    <span className="text-sm text-ink-2">{s.reasons.slice(0, 2).join(" · ")}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="paper-card p-4">
          <h2 className="text-2xl font-bold">Other ways to count</h2>
          <ul className="mt-3 grid gap-2 text-[15px]">
            <li><Link className="font-semibold text-want underline" href="/list">Tick them off a list</Link> by continent, with search</li>
            <li><Link className="font-semibold text-want underline" href="/swipe">Swipe through cards</Link>: been, want to go, not yet</li>
            <li><Link className="font-semibold text-want underline" href="/globe">Spin the globe</Link> and tap to mark</li>
            <li><Link className="font-semibold text-want underline" href="/trips">Log a trip</Link> and its stops fill in for you</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
