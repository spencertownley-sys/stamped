"use client";
import { useState } from "react";
import { useHydrated, useToday, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { COUNTRIES, MONTHS } from "@/lib/places";
import { RARITY_LABEL } from "@/lib/stats";
import { PageTitle } from "./ui";
import type { Place } from "@/lib/types";

function Months({ p, month }: { p: Place; month: number }) {
  return (
    <div className="flex gap-[2px]" aria-label={`Best months: ${p.bestMonths?.map((m) => MONTHS[m - 1]).join(", ")}`}>
      {MONTHS.map((m, i) => (
        <span key={m} className="h-2.5 flex-1 rounded-sm" style={{ background: p.bestMonths?.includes(i + 1) ? (i + 1 === month ? "var(--visited)" : "var(--lived)") : "var(--paper-2)" }} title={m} />
      ))}
    </div>
  );
}

export default function WhenToGo() {
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const open = useUi((s) => s.open);
  const today = useToday();
  const [picked, setMonth] = useState<number | null>(null);
  const month = picked ?? (today ? today.getMonth() + 1 : 1);
  const good = COUNTRIES.filter((p) => p.bestMonths?.includes(month));
  const wants = hydrated ? good.filter((p) => entries[p.id]?.s === "want") : [];
  const fresh = hydrated ? good.filter((p) => !entries[p.id]).sort((a, b) => b.rarity - a.rarity) : good;
  const wantsLater = hydrated ? COUNTRIES.filter((p) => entries[p.id]?.s === "want" && !p.bestMonths?.includes(month)) : [];

  const Card = ({ p }: { p: Place }) => (
    <li>
      <button type="button" onClick={() => open(p.id)} className="paper-card grid h-full w-full gap-2 p-3 text-left hover:border-ink">
        <span className="flex items-center gap-2">
          <span className="text-2xl" aria-hidden>{p.flag}</span>
          <b>{p.name}</b>
        </span>
        <Months p={p} month={month} />
        <span className="text-sm text-ink-2">{RARITY_LABEL[p.rarity]}</span>
      </button>
    </li>
  );

  return (
    <div className="grid gap-5">
      <PageTitle title={`Where to go in ${MONTHS[month - 1]}`}>
        <label className="flex items-center gap-2">
          <span className="label">Month</span>
          <select className="field w-auto" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </PageTitle>
      <p className="-mt-3 max-w-2xl text-ink-2">Best months are a general guide for weather and dry seasons in each country&apos;s main travel regions. Large countries vary a lot by region.</p>
      <section>
        <h2 className="text-2xl font-bold">From your bucket list ({wants.length})</h2>
        {wants.length ? (
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(15em,1fr))] gap-3">
            {wants.map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-ink-2">None of your want-to-go places are at their best in {MONTHS[month - 1]}. Mark places as Want to go to see them here.</p>
        )}
      </section>
      {wantsLater.length > 0 && (
        <section>
          <h2 className="text-xl font-bold">Bucket list, better another month</h2>
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(15em,1fr))] gap-3">
            {wantsLater.map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="text-2xl font-bold">New stamps that are good in {MONTHS[month - 1]} ({fresh.length})</h2>
        <p className="text-sm text-ink-2">Rarest first.</p>
        <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(15em,1fr))] gap-3">
          {fresh.map((p) => (
            <Card key={p.id} p={p} />
          ))}
        </ul>
      </section>
    </div>
  );
}
