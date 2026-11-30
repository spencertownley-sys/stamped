"use client";
import { useState } from "react";
import WorldMap from "./WorldMap";
import { Empty, PageTitle, PlaceSearch } from "./ui";
import { useHydrated } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { BY_ID } from "@/lib/places";
import { distanceKm, fmtKm } from "@/lib/geo";
import type { Trip } from "@/lib/types";
import { track } from "@/lib/analytics";

const blank = (): Trip => ({ id: Math.random().toString(36).slice(2, 10), name: "", stops: [] });

function routeOf(t: Trip): [number, number][] {
  return t.stops.map((id) => BY_ID.get(id)).filter(Boolean).map((p) => [p!.lng, p!.lat]);
}
function lengthOf(t: Trip): number {
  let km = 0;
  for (let i = 1; i < t.stops.length; i++) {
    const a = BY_ID.get(t.stops[i - 1]);
    const b = BY_ID.get(t.stops[i]);
    if (a && b) km += distanceKm(a, b);
  }
  return km;
}

function Editor({ initial, onDone }: { initial: Trip; onDone: () => void }) {
  const saveTrip = useStore((s) => s.saveTrip);
  const [t, setT] = useState<Trip>(initial);
  const [err, setErr] = useState("");
  const move = (i: number, d: number) => {
    const s = [...t.stops];
    const j = i + d;
    if (j < 0 || j >= s.length) return;
    [s[i], s[j]] = [s[j], s[i]];
    setT({ ...t, stops: s });
  };
  return (
    <form
      className="paper-card grid gap-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!t.name.trim()) return setErr("Give the trip a name.");
        if (!t.stops.length) return setErr("Add at least one stop.");
        if (t.start && t.end && t.end < t.start) return setErr("The end date is before the start date.");
        saveTrip({ ...t, name: t.name.trim() });
        track("trip_saved", { stops: t.stops.length });
        onDone();
      }}
    >
      <h2 className="text-2xl font-bold">{initial.name ? "Edit trip" : "New trip"}</h2>
      <label className="grid gap-1">
        <span className="label">Trip name</span>
        <input className="field" value={t.name} maxLength={60} placeholder="Balkans by bus" onChange={(e) => setT({ ...t, name: e.target.value })} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1">
          <span className="label">Start</span>
          <input className="field" type="date" value={t.start ?? ""} onChange={(e) => setT({ ...t, start: e.target.value || undefined })} />
        </label>
        <label className="grid gap-1">
          <span className="label">End</span>
          <input className="field" type="date" value={t.end ?? ""} onChange={(e) => setT({ ...t, end: e.target.value || undefined })} />
        </label>
      </div>
      <div className="grid gap-2">
        <span className="label">Stops, in order</span>
        <PlaceSearch placeholder="Add a stop" onPick={(p) => !t.stops.includes(p.id) && setT({ ...t, stops: [...t.stops, p.id] })} />
        <ol className="grid gap-1">
          {t.stops.map((id, i) => (
            <li key={id} className="flex items-center gap-2 rounded-lg bg-paper-2 px-3 py-1.5">
              <span className="tnum w-6 text-ink-2">{i + 1}.</span>
              <span className="flex-1">
                {BY_ID.get(id)?.flag} {BY_ID.get(id)?.name}
              </span>
              <button type="button" className="h-11 w-11 rounded hover:bg-paper" aria-label={`Move ${BY_ID.get(id)?.name} up`} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" className="h-11 w-11 rounded hover:bg-paper" aria-label={`Move ${BY_ID.get(id)?.name} down`} onClick={() => move(i, 1)}>
                ↓
              </button>
              <button type="button" className="h-11 w-11 rounded hover:bg-paper" aria-label={`Remove ${BY_ID.get(id)?.name}`} onClick={() => setT({ ...t, stops: t.stops.filter((x) => x !== id) })}>
                ×
              </button>
            </li>
          ))}
        </ol>
      </div>
      <label className="grid gap-1">
        <span className="label">Notes</span>
        <textarea className="field min-h-20" maxLength={500} value={t.note ?? ""} onChange={(e) => setT({ ...t, note: e.target.value || undefined })} />
      </label>
      <p role="alert" className="min-h-5 text-sm text-visited">
        {err}
      </p>
      <p className="-mt-3 text-sm text-ink-2">Saving marks every stop as visited and fills in its first-visit year from the start date.</p>
      <div className="flex gap-2">
        <button className="btn btn-primary" type="submit">
          Save trip
        </button>
        <button className="btn btn-quiet" type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function TripJournal() {
  const hydrated = useHydrated();
  const trips = useStore((s) => s.trips);
  const deleteTrip = useStore((s) => s.deleteTrip);
  const [editing, setEditing] = useState<Trip | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const sorted = [...trips].sort((a, b) => (b.start ?? "").localeCompare(a.start ?? ""));

  return (
    <div className="grid gap-5">
      <PageTitle title="Trip journal">
        {!editing && (
          <button type="button" className="btn btn-primary" onClick={() => setEditing(blank())}>
            + New trip
          </button>
        )}
      </PageTitle>
      {editing && <Editor initial={editing} onDone={() => setEditing(null)} />}
      {hydrated && !trips.length && !editing && <Empty title="No trips yet">Group places into named trips with dates and a route. Stops are added to your count automatically.</Empty>}
      <div className="grid gap-5 lg:grid-cols-2">
        {sorted.map((t) => (
          <article key={t.id} className="paper-card overflow-hidden">
            <WorldMap fill={(id) => (t.stops.includes(id) ? "var(--visited)" : "var(--land)")} route={routeOf(t)} zoomable={false} focusId={undefined} label={`Route of ${t.name}`} />
            <div className="grid gap-2 border-t border-line p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-2xl font-bold">{t.name}</h2>
                <span className="text-sm text-ink-2">
                  {t.start ?? "No date"}
                  {t.end ? ` to ${t.end}` : ""}
                </span>
              </div>
              <p className="text-[15px]">{t.stops.map((id) => BY_ID.get(id)?.name).join(" → ")}</p>
              <p className="text-sm text-ink-2">
                {t.stops.length} stops{t.stops.length > 1 ? ` · about ${fmtKm(lengthOf(t))} as the crow flies` : ""}
              </p>
              {t.note && <p className="text-[15px] italic">{t.note}</p>}
              <div className="flex gap-2">
                <button type="button" className="btn btn-quiet" onClick={() => setEditing(t)}>
                  Edit
                </button>
                {confirm === t.id ? (
                  <>
                    <button type="button" className="btn btn-primary" onClick={() => (deleteTrip(t.id), setConfirm(null))}>
                      Delete trip
                    </button>
                    <button type="button" className="btn btn-quiet" onClick={() => setConfirm(null)}>
                      Keep
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn btn-quiet" onClick={() => setConfirm(t.id)}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
