"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import WorldMap from "./WorldMap";
import { PageTitle } from "./ui";
import { useHydrated } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { BY_ID, CONTINENTS, COUNTRIES } from "@/lib/places";
import type { Place } from "@/lib/types";
import { track } from "@/lib/analytics";

type Mode = "flag" | "map";
type Scope = "all" | "unvisited" | (typeof CONTINENTS)[number];
const ROUND = 10;

interface Q {
  answer: Place;
  options: Place[];
}

function pickRound(pool: Place[]): Q[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, ROUND);
  return shuffled.map((answer) => {
    const near = COUNTRIES.filter((p) => p.id !== answer.id && p.continent === answer.continent);
    const far = COUNTRIES.filter((p) => p.id !== answer.id && p.continent !== answer.continent);
    const wrong = [...near.sort(() => Math.random() - 0.5), ...far.sort(() => Math.random() - 0.5)].slice(0, 3);
    return { answer, options: [answer, ...wrong].sort(() => Math.random() - 0.5) };
  });
}

export default function Quiz() {
  const hydrated = useHydrated();
  const entries = useStore((s) => s.entries);
  const best = useStore((s) => s.quiz.best);
  const recordQuiz = useStore((s) => s.recordQuiz);
  const [mode, setMode] = useState<Mode>("flag");
  const [scope, setScope] = useState<Scope>("unvisited");
  const [round, setRound] = useState<Q[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const pool = useMemo(() => {
    if (scope === "all") return COUNTRIES;
    if (scope === "unvisited") {
      const l = COUNTRIES.filter((p) => !(hydrated && (entries[p.id]?.s === "visited" || entries[p.id]?.s === "lived")));
      return l.length >= ROUND ? l : COUNTRIES;
    }
    return COUNTRIES.filter((p) => p.continent === scope);
  }, [scope, entries, hydrated]);

  const start = () => {
    setRound(pickRound(mode === "map" ? pool.filter((p) => p.onMap && p.area > 2000) : pool));
    setI(0);
    setScore(0);
    setPicked(null);
  };
  const q = round?.[i];
  const finished = round && i >= round.length;

  const choose = useCallback(
    (id: string) => {
      if (!q || picked) return;
      setPicked(id);
      if (id === q.answer.id) setScore((s) => s + 1);
    },
    [q, picked],
  );
  const next = useCallback(() => {
    if (!round) return;
    const n = i + 1;
    setI(n);
    setPicked(null);
    if (n >= round.length) {
      recordQuiz(score, score);
      track("quiz_done", { mode, score });
    }
  }, [i, round, score, recordQuiz, mode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && !picked) choose(q.options[n - 1].id);
      else if ((e.key === "Enter" || e.key === " ") && picked) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, picked, choose, next]);

  return (
    <div className="grid gap-5">
      <PageTitle title="Flag and map quiz">
        <p className="text-ink-2">
          Best round: <b className="tnum">{hydrated ? best : 0}</b>/{ROUND}
        </p>
      </PageTitle>
      {!round || finished ? (
        <div className="paper-card guilloche grid gap-4 p-6">
          {finished && (
            <p className="font-display text-5xl font-bold">
              <span className="text-visited">{score}</span>/{round!.length} {score >= 8 ? "Superb." : score >= 5 ? "Nicely done." : "Keep exploring."}
            </p>
          )}
          <fieldset className="grid gap-2">
            <legend className="label">Quiz type</legend>
            <div className="flex flex-wrap gap-2">
              {(["flag", "map"] as const).map((m) => (
                <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`btn ${mode === m ? "bg-ink text-paper" : "btn-quiet"}`}>
                  {m === "flag" ? "Name the flag" : "Name the highlighted country"}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="grid max-w-sm gap-1">
            <span className="label">Countries</span>
            <select className="field" value={scope} onChange={(e) => setScope(e.target.value as Scope)}>
              <option value="unvisited">Ones I haven&apos;t been to</option>
              <option value="all">All 195</option>
              {CONTINENTS.filter((c) => c !== "Antarctica").map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <div>
            <button type="button" className="btn btn-primary" onClick={start}>
              {finished ? "Play again" : "Start a round of 10"}
            </button>
          </div>
        </div>
      ) : (
        q && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="paper-card grid place-items-center overflow-hidden p-2">
              {mode === "flag" ? (
                <span className="py-8 text-[clamp(120px,22vw,200px)] leading-none" role="img" aria-label="Flag to identify">
                  {q.answer.flag}
                </span>
              ) : (
                <WorldMap fill={(id) => (id === q.answer.id ? "var(--visited)" : "var(--land)")} highlight={q.answer.id} focusId={q.answer.id} label="Map with one country highlighted" key={q.answer.id} />
              )}
            </div>
            <div className="grid content-start gap-3">
              <p className="stamp-text text-sm text-ink-2">
                Question {i + 1} of {round!.length} · score {score}
              </p>
              <h2 className="text-3xl font-bold">{mode === "flag" ? "Whose flag is this?" : "Which country is highlighted?"}</h2>
              <ul className="grid gap-2">
                {q.options.map((o, n) => {
                  const right = picked && o.id === q.answer.id;
                  const wrong = picked === o.id && o.id !== q.answer.id;
                  return (
                    <li key={o.id}>
                      <button
                        type="button"
                        disabled={!!picked}
                        onClick={() => choose(o.id)}
                        className="flex min-h-12 w-full items-center gap-3 rounded-xl border-2 px-4 text-left font-semibold"
                        style={{ borderColor: right ? "var(--lived)" : wrong ? "var(--visited)" : "var(--line)", background: right ? "color-mix(in oklab, var(--lived) 15%, transparent)" : wrong ? "color-mix(in oklab, var(--visited) 12%, transparent)" : "var(--card)" }}
                      >
                        <span className="tnum text-ink-2">{n + 1}</span>
                        {o.name}
                        {right && <span className="ml-auto">✓</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p role="status" className="min-h-6">
                {picked && (picked === q.answer.id ? "Correct." : `It's ${q.answer.name}.`)} {picked && BY_ID.get(q.answer.id)?.capital ? `Capital: ${q.answer.capital}.` : ""}
              </p>
              {picked && (
                <button type="button" className="btn btn-primary justify-self-start" onClick={next} autoFocus>
                  {i + 1 >= round!.length ? "See score" : "Next question"}
                </button>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
