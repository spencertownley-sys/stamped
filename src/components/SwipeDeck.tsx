"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { CONTINENTS, COUNTRIES, TERRITORIES, US_STATES, CA_PROVINCES, MONTHS, flagOf } from "@/lib/places";
import { useHydrated } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import type { Place, Status } from "@/lib/types";
import Silhouette from "./Silhouette";
import { Empty, PageTitle } from "./ui";

type Deck = "popular" | "random" | "territories" | "states" | (typeof CONTINENTS)[number];

function shuffle<T>(a: T[], seed: number): T[] {
  const r = [...a];
  let s = seed;
  for (let i = r.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export default function SwipeDeck() {
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const setStatus = useStore((s) => s.setStatus);
  const [deck, setDeck] = useState<Deck>("popular");
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<{ id: string; prev?: Status }[]>([]);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [fly, setFly] = useState<"left" | "right" | "up" | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [seed, setSeed] = useState(1);

  const pool = useMemo(() => {
    let list: Place[];
    if (deck === "popular") list = [...COUNTRIES].sort((a, b) => a.rarity - b.rarity || b.area - a.area);
    else if (deck === "random") list = shuffle(COUNTRIES, seed);
    else if (deck === "territories") list = TERRITORIES;
    else if (deck === "states") list = [...US_STATES, ...CA_PROVINCES];
    else list = COUNTRIES.filter((p) => p.continent === deck);
    return list;
  }, [deck, seed]);

  const queue = hydrated ? pool.filter((p) => !entries[p.id] && !skipped.has(p.id)) : [];
  const card = queue[0];
  const next = queue[1];

  const act = (kind: "left" | "right" | "up" | "lived") => {
    if (!card) return;
    const prev = entries[card.id]?.s;
    setHistory((h) => [...h.slice(-30), { id: card.id, prev }]);
    setFly(kind === "lived" ? "right" : kind);
    setTimeout(() => {
      if (kind === "left") setSkipped((s) => new Set(s).add(card.id));
      else setStatus(card.id, kind === "right" ? "visited" : kind === "up" ? "want" : "lived");
      setFly(null);
      setDrag({ x: 0, y: 0, active: false });
    }, 180);
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setSkipped((s) => {
      const n = new Set(s);
      n.delete(last.id);
      return n;
    });
    setStatus(last.id, last.prev ?? null);
  };

  const actRef = useRef(act);
  const undoRef = useRef(undo);
  useEffect(() => {
    actRef.current = act;
    undoRef.current = undo;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,select,textarea")) return;
      if (e.key === "ArrowRight") actRef.current("right");
      else if (e.key === "ArrowLeft") actRef.current("left");
      else if (e.key === "ArrowUp") {
        e.preventDefault();
        actRef.current("up");
      } else if (e.key.toLowerCase() === "z") undoRef.current();
      else if (e.key.toLowerCase() === "l") actRef.current("lived");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setDrag({ x: 0, y: 0, active: true });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, active: true });
  };
  const onUp = () => {
    start.current = null;
    if (drag.x > 110) act("right");
    else if (drag.x < -110) act("left");
    else if (drag.y < -110) act("up");
    else setDrag({ x: 0, y: 0, active: false });
  };

  const tx = fly === "right" ? 600 : fly === "left" ? -600 : drag.x;
  const ty = fly === "up" ? -700 : drag.y;
  const hint = drag.x > 50 ? "Been" : drag.x < -50 ? "Not yet" : drag.y < -50 ? "Want to go" : "";
  const done = pool.length - queue.length;

  return (
    <div>
      <PageTitle title="Swipe through the world">
        <label className="flex items-center gap-2">
          <span className="label">Deck</span>
          <select className="field w-auto" value={deck} onChange={(e) => {
              if (e.target.value === "random") setSeed(1 + Math.floor(Math.random() * 1e6));
              setDeck(e.target.value as Deck);
            }}>
            <option value="popular">Most visited first</option>
            <option value="random">Shuffled</option>
            {CONTINENTS.filter((c) => c !== "Antarctica").map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="territories">Territories and islands</option>
            <option value="states">US states and Canadian provinces</option>
          </select>
        </label>
      </PageTitle>

      <div className="grid gap-6 md:grid-cols-[minmax(0,420px)_minmax(0,1fr)] md:items-start">
        <div className="relative mx-auto h-[540px] w-full max-w-[420px]">
          {!hydrated ? null : !card ? (
            <Empty title="Deck finished">You&apos;ve sorted every card in this deck. Pick another deck above.</Empty>
          ) : (
            <>
              {next && (
                <div className="paper-card guilloche absolute inset-0 scale-[0.96] opacity-70" aria-hidden>
                  <div className="p-6 text-6xl">{flagOf(next)}</div>
                </div>
              )}
              <article
                key={card.id}
                aria-roledescription="card"
                aria-label={card.name}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                className="paper-card guilloche absolute inset-0 flex cursor-grab touch-none flex-col p-6 shadow-xl select-none"
                style={{ transform: `translate(${tx}px, ${ty}px) rotate(${tx / 18}deg)`, transition: drag.active && !fly ? "none" : "transform .18s ease-out" }}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-6xl leading-none" aria-hidden>
                    {flagOf(card)}
                  </span>
                  <span className="stamp-text text-sm text-ink-2">{card.continent}</span>
                </div>
                <h2 className="mt-3 text-4xl font-bold">{card.name}</h2>
                <p className="text-ink-2">{card.capital ? `Capital: ${card.capital}` : card.subregion}</p>
                <div className="grid flex-1 place-items-center py-2">
                  <Silhouette id={card.id} size={190} />
                </div>
                {card.fact && <p className="text-[15px]">{card.fact}</p>}
                {card.bestMonths && <p className="mt-2 text-sm text-ink-2">Best months: {card.bestMonths.map((m) => MONTHS[m - 1].slice(0, 3)).join(", ")}</p>}
                {hint && (
                  <span
                    className="stamp-text absolute top-8 left-1/2 -translate-x-1/2 -rotate-12 rounded-lg border-4 px-4 py-1 text-3xl"
                    style={{ color: hint === "Been" ? "var(--visited)" : hint === "Want to go" ? "var(--want)" : "var(--ink-2)", borderColor: "currentColor" }}
                  >
                    {hint}
                  </span>
                )}
              </article>
            </>
          )}
        </div>

        <div className="grid gap-4">
          <div className="grid grid-cols-3 gap-2">
            <button type="button" className="btn btn-quiet min-h-14" onClick={() => act("left")} disabled={!card}>
              ← Not yet
            </button>
            <button type="button" className="btn min-h-14 border-want text-want" onClick={() => act("up")} disabled={!card}>
              ↑ Want to go
            </button>
            <button type="button" className="btn btn-primary min-h-14" onClick={() => act("right")} disabled={!card}>
              Been →
            </button>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-quiet flex-1 border-lived text-lived" onClick={() => act("lived")} disabled={!card}>
              I lived here (L)
            </button>
            <button type="button" className="btn btn-quiet flex-1" onClick={undo} disabled={!history.length}>
              Undo (Z)
            </button>
          </div>
          {/* Screen readers hear the next card after each action (WCAG 4.1.3). */}
          <p className="sr-only" role="status">
            {hydrated ? (card ? `Next card: ${card.name}` : "Deck finished") : ""}
          </p>
          <div className="paper-card p-4 text-[15px]">
            <p>
              <b className="tnum">{done}</b> of {pool.length} sorted in this deck, <b className="tnum">{queue.length}</b> to go.
            </p>
            <p className="mt-2 text-ink-2">Drag the card right if you&apos;ve been, up if you want to go, left to skip. Keyboard: arrow keys, L for lived, Z to undo.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
