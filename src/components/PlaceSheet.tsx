"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import { useUi } from "@/lib/hooks";
import { BY_ID, MONTHS, flagOf, kindLabel } from "@/lib/places";
import { RARITY_LABEL } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { Stars, StatusButtons } from "./ui";
import Stamp from "./Stamp";

/** Side sheet (bottom sheet on phones) with status and details for one place. */
export default function PlaceSheet() {
  const id = useUi((s) => s.openId);
  const openPlace = useUi((s) => s.open);
  const close = useCallback(() => openPlace(null), [openPlace]);
  const entry = useStore((s) => (id ? s.entries[id] : undefined));
  const dishTried = useStore((s) => (id ? !!(s.entries[id]?.d || s.dishes[id]) : false));
  const updateEntry = useStore((s) => s.updateEntry);
  const toggleDish = useStore((s) => s.toggleDish);
  const ref = useRef<HTMLDivElement>(null);
  const place = id ? BY_ID.get(id) : undefined;

  useEffect(() => {
    if (!id) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [id, close]);

  if (!place) return null;
  const been = entry?.s === "visited" || entry?.s === "lived";
  const year = new Date().getFullYear();

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-end md:items-stretch" role="presentation">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/30" onClick={close} />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="paper-card guilloche relative max-h-[88svh] w-full overflow-y-auto rounded-b-none p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl outline-none md:max-h-none md:w-[420px] md:rounded-none md:rounded-l-2xl"
      >
        <div className="flex items-start gap-3">
          <span className="text-5xl leading-none" aria-hidden>
            {flagOf(place)}
          </span>
          <div className="flex-1">
            <h2 id="sheet-title" className="text-3xl font-bold">
              {place.name}
            </h2>
            <p className="text-sm text-ink-2">
              {kindLabel(place)} · {place.subregion}
            </p>
          </div>
          <button type="button" onClick={close} className="btn btn-quiet h-11 w-11 p-0 text-xl" aria-label="Close details">
            ×
          </button>
        </div>

        <div className="mt-4">
          <StatusButtons id={place.id} />
        </div>

        {entry && (
          <div className="mt-5 grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1">
                <span className="label">{been ? "First visit (year)" : "Planned year"}</span>
                <input
                  className="field tnum"
                  type="number"
                  inputMode="numeric"
                  min={1900}
                  max={year + 10}
                  value={entry.y ?? ""}
                  placeholder={String(year)}
                  onChange={(e) => updateEntry(place.id, { y: e.target.value ? Number(e.target.value) : undefined })}
                />
              </label>
              {been && (
                <label className="grid gap-1">
                  <span className="label">Number of visits</span>
                  <input className="field tnum" type="number" inputMode="numeric" min={1} max={999} value={entry.v ?? ""} placeholder="1" onChange={(e) => updateEntry(place.id, { v: e.target.value ? Number(e.target.value) : undefined })} />
                </label>
              )}
            </div>
            {been && (
              <div className="grid gap-1">
                <span className="label">Your rating</span>
                <Stars value={entry.r} onChange={(r) => updateEntry(place.id, { r })} label={`Rating for ${place.name}`} />
              </div>
            )}
            <label className="grid gap-1">
              <span className="label">Note</span>
              <textarea className="field min-h-20" maxLength={280} value={entry.n ?? ""} placeholder={been ? "A memory from this place" : "Why you want to go"} onChange={(e) => updateEntry(place.id, { n: e.target.value || undefined })} />
            </label>
          </div>
        )}

        {been && (
          <div className="mt-5 grid place-items-center">
            <Stamp place={place} entry={entry} size={140} animate />
          </div>
        )}

        <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
          {place.capital && (
            <>
              <dt className="text-ink-2">Capital</dt>
              <dd>{place.capital}</dd>
            </>
          )}
          {place.bestMonths && (
            <>
              <dt className="text-ink-2">Best time</dt>
              <dd>{place.bestMonths.map((m) => MONTHS[m - 1].slice(0, 3)).join(", ")}</dd>
            </>
          )}
          {place.kind !== "state" && place.kind !== "province" && (
            <>
              <dt className="text-ink-2">Visitors</dt>
              <dd>
                {RARITY_LABEL[place.rarity]} <span className="text-ink-2">(approx.)</span>
              </dd>
            </>
          )}
          {place.dish && (
            <>
              <dt className="text-ink-2">Try</dt>
              <dd>
                <label className="flex items-start gap-2">
                  <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--visited)]" checked={dishTried} onChange={() => toggleDish(place.id)} />
                  <span>
                    <b>{place.dish}</b>
                    {place.dishNote ? ` · ${place.dishNote}` : ""}
                  </span>
                </label>
              </dd>
            </>
          )}
        </dl>
        {place.fact && <p className="mt-4 border-l-4 border-gold pl-3 text-[15px]">{place.fact}</p>}
        {(place.kind === "country" || place.kind === "territory") && (
          <Link href={`/countries/${place.slug}`} className="mt-4 inline-block font-semibold text-want underline" onClick={close}>
            More about {place.name}
          </Link>
        )}
      </div>
    </div>
  );
}
