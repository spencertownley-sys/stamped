"use client";
import { useId, useMemo, useRef, useState } from "react";
import { PLACES, flagOf, kindLabel } from "@/lib/places";
import { useStore } from "@/lib/store";
import type { Place, Status } from "@/lib/types";

export const STATUS_META: Record<Status, { label: string; color: string }> = {
  visited: { label: "Visited", color: "var(--visited)" },
  want: { label: "Want to go", color: "var(--want)" },
  lived: { label: "Lived there", color: "var(--lived)" },
};

export function StatusButtons({ id, size = "md" }: { id: string; size?: "sm" | "md" }) {
  const s = useStore((st) => st.entries[id]?.s);
  const setStatus = useStore((st) => st.setStatus);
  return (
    <div role="group" aria-label="Status" className="flex flex-wrap gap-1.5">
      {(Object.keys(STATUS_META) as Status[]).map((k) => {
        const on = s === k;
        return (
          <button
            key={k}
            type="button"
            aria-pressed={on}
            onClick={() => setStatus(id, on ? null : k)}
            className={`rounded-full border-2 font-semibold transition-colors ${size === "sm" ? "min-h-11 px-3 text-sm" : "min-h-11 px-4"}`}
            style={{ borderColor: STATUS_META[k].color, background: on ? STATUS_META[k].color : "transparent", color: on ? "var(--on-accent)" : STATUS_META[k].color }}
          >
            {on ? "✓ " : ""}
            {STATUS_META[k].label}
          </button>
        );
      })}
    </div>
  );
}

export function Stars({ value, onChange, label = "Rating" }: { value?: number; onChange: (v: number | undefined) => void; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(value === n ? undefined : n)}
          className="grid h-11 w-11 place-items-center text-2xl leading-none"
          style={{ color: value && n <= value ? "var(--gold)" : "var(--line)" }}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/** Accessible search box over every place. Enter picks the highlighted result. */
export function PlaceSearch({ onPick, placeholder = "Find a country, island or state", filter, autoFocus }: { onPick: (p: Place) => void; placeholder?: string; filter?: (p: Place) => boolean; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const pool = filter ? PLACES.filter(filter) : PLACES;
    const starts = pool.filter((p) => p.name.toLowerCase().startsWith(s) || p.id.toLowerCase() === s);
    const has = pool.filter((p) => !starts.includes(p) && (p.name.toLowerCase().includes(s) || p.official?.toLowerCase().includes(s) || p.capital?.toLowerCase().includes(s)));
    return [...starts, ...has].slice(0, 8);
  }, [q, filter]);
  const pick = (p: Place) => {
    onPick(p);
    setQ("");
    setOpen(false);
  };
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <input
        ref={input}
        id={id}
        autoFocus={autoFocus}
        className="field pl-10"
        type="search"
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={`${id}-list`}
        aria-activedescendant={results[active] ? `${id}-${results[active].id}` : undefined}
        aria-autocomplete="list"
        placeholder={placeholder}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            pick(results[active]);
          } else if (e.key === "Escape") setOpen(false);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-ink-2" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="8.5" cy="8.5" r="5.5" />
        <path d="m13 13 4.5 4.5" />
      </svg>
      {open && results.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className="paper-card absolute z-30 mt-1 max-h-80 w-full overflow-auto py-1 shadow-lg">
          {results.map((p, i) => (
            <li
              key={p.id}
              id={`${id}-${p.id}`}
              role="option"
              aria-selected={i === active}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${i === active ? "bg-paper-2" : ""}`}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(p);
              }}
              onMouseEnter={() => setActive(i)}
            >
              <span className="text-xl" aria-hidden>
                {flagOf(p)}
              </span>
              <span className="flex-1">
                <span className="block font-medium">{p.name}</span>
                <span className="block text-sm text-ink-2">{kindLabel(p)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ProgressBar({ value, max, color = "var(--visited)", label }: { value: number; max: number; color?: string; label?: string }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-paper-2" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-[clamp(32px,4.5vw,48px)] font-bold">{title}</h1>
      {children}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="paper-card guilloche p-8 text-center">
      <h2 className="text-2xl font-bold">{title}</h2>
      <div className="mt-2 text-ink-2">{children}</div>
    </div>
  );
}
