"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { AppData, Entry, Settings, Status, Trip } from "./types";
import { SUBNATIONAL } from "./places";
import { track } from "./analytics";

export const STORAGE_KEY = "stamped:v1";
const SUBNATIONAL_PARENT: Record<string, string> = Object.fromEntries(SUBNATIONAL.map((p) => [p.id, p.parent!]));

export const emptyData = (): AppData => ({
  version: 1,
  entries: {},
  dishes: {},
  trips: [],
  settings: { showTerritories: true, showSubnational: false, quickTap: false },
  quiz: { best: 0, correct: 0 },
  updatedAt: 0,
});

interface Actions {
  setStatus: (id: string, s: Status | null) => void;
  /** none → visited → want → lived → none */
  cycle: (id: string) => void;
  markVisited: (id: string) => void;
  updateEntry: (id: string, patch: Partial<Omit<Entry, "t" | "s">>) => void;
  toggleDish: (id: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
  saveTrip: (trip: Trip) => void;
  deleteTrip: (id: string) => void;
  recordQuiz: (score: number, correct: number) => void;
  replaceAll: (data: AppData) => void;
  reset: () => void;
}

export type Store = AppData & Actions;

const ORDER: (Status | null)[] = [null, "visited", "want", "lived"];
const now = () => Date.now();

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...emptyData(),
      setStatus: (id, s) => {
        if (s) track("mark", { status: s });
        set((st) => {
          const entries = { ...st.entries };
          if (!s) delete entries[id];
          else entries[id] = { ...entries[id], s, t: now() };
          // Being in a US state or Canadian province means you've been to that country.
          const parent = SUBNATIONAL_PARENT[id];
          if (parent && (s === "visited" || s === "lived") && entries[parent]?.s !== "visited" && entries[parent]?.s !== "lived") {
            entries[parent] = { ...entries[parent], s: "visited", t: now() };
          }
          return { entries, updatedAt: now() };
        });
      },
      cycle: (id) => {
        const cur = get().entries[id]?.s ?? null;
        get().setStatus(id, ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length]);
      },
      markVisited: (id) => {
        const cur = get().entries[id]?.s;
        if (cur !== "visited" && cur !== "lived") get().setStatus(id, "visited");
      },
      updateEntry: (id, patch) =>
        set((st) => {
          const prev = st.entries[id] ?? { s: "visited" as Status, t: now() };
          return { entries: { ...st.entries, [id]: { ...prev, ...patch, t: now() } }, updatedAt: now() };
        }),
      toggleDish: (id) =>
        set((st) => {
          const e = st.entries[id];
          if (e) return { entries: { ...st.entries, [id]: { ...e, d: !e.d, t: now() } }, updatedAt: now() };
          const dishes = { ...st.dishes };
          if (dishes[id]) delete dishes[id];
          else dishes[id] = true;
          return { dishes, updatedAt: now() };
        }),
      setSettings: (patch) => set((st) => ({ settings: { ...st.settings, ...patch }, updatedAt: now() })),
      saveTrip: (trip) =>
        set((st) => {
          const trips = st.trips.some((t) => t.id === trip.id) ? st.trips.map((t) => (t.id === trip.id ? trip : t)) : [...st.trips, trip];
          // A trip with a start date fills in first-visit years and marks stops as visited.
          const entries = { ...st.entries };
          const year = trip.start ? Number(trip.start.slice(0, 4)) : undefined;
          for (const id of trip.stops) {
            const e = entries[id];
            const s: Status = e?.s === "lived" ? "lived" : "visited";
            entries[id] = { ...e, s, y: e?.y && year ? Math.min(e.y, year) : e?.y ?? year, t: now() };
            const parent = SUBNATIONAL_PARENT[id];
            if (parent && entries[parent]?.s !== "visited" && entries[parent]?.s !== "lived") entries[parent] = { ...entries[parent], s: "visited", t: now() };
          }
          return { trips, entries, updatedAt: now() };
        }),
      deleteTrip: (id) => set((st) => ({ trips: st.trips.filter((t) => t.id !== id), updatedAt: now() })),
      recordQuiz: (score, correct) =>
        set((st) => ({ quiz: { best: Math.max(st.quiz.best, score), correct: st.quiz.correct + correct }, updatedAt: now() })),
      replaceAll: (data) => set({ ...emptyData(), ...data, settings: { ...emptyData().settings, ...data.settings } }),
      reset: () => set({ ...emptyData(), updatedAt: now() }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ version, entries, dishes, trips, settings, quiz, updatedAt }) => ({ version, entries, dishes, trips, settings, quiz, updatedAt }),
    },
  ),
);

export function snapshot(): AppData {
  const { version, entries, dishes, trips, settings, quiz, updatedAt } = useStore.getState();
  return { version, entries, dishes, trips, settings, quiz, updatedAt };
}

export const isBeen = (e?: Entry) => e?.s === "visited" || e?.s === "lived";
