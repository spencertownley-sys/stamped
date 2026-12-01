"use client";
import { useState } from "react";
import WorldMap from "./WorldMap";
import { Empty, PageTitle } from "./ui";
import { useHash, useHydrated, useUi } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { COUNTRIES, BY_ID } from "@/lib/places";
import { decode, payloadEntries } from "@/lib/share";
import { isSyncEnabled, publicProfile, useSyncEnabled } from "@/lib/sync";
import type { Entry } from "@/lib/types";
import { track } from "@/lib/analytics";

const isBeen = (e?: Entry) => e?.s === "visited" || e?.s === "lived";

function List({ title, items, color, open }: { title: string; items: typeof COUNTRIES; color: string; open: (id: string) => void }) {
  return (
    <section className="paper-card p-4">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <i className="inline-block h-3.5 w-3.5 rounded-sm" style={{ background: color }} /> {title} <span className="tnum text-ink-2">({items.length})</span>
      </h2>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {items.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => open(p.id)} className="rounded-full border border-line px-2.5 py-1 text-sm hover:bg-paper-2">
              {p.flag} {p.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Compare() {
  const hydrated = useHydrated();
  const mine = useStore((s) => s.entries);
  const open = useUi((s) => s.open);
  const [input, setInput] = useState("");
  const [loaded, setFriend] = useState<{ name: string; entries: Record<string, Entry> } | null>(null);
  const hash = useHash();
  const syncOn = useSyncEnabled();
  const fromHash = hash ? decode(hash) : null;
  const friend = loaded ?? (fromHash ? { name: fromHash.n || "Your friend", entries: payloadEntries(fromHash) } : null);
  const [err, setErr] = useState("");

  const load = async (raw: string) => {
    setErr("");
    const v = raw.trim();
    if (!v) return;
    const code = v.includes("#") ? v.slice(v.indexOf("#") + 1) : v;
    const p = decode(code);
    if (p) {
      setFriend({ name: p.n || "Your friend", entries: payloadEntries(p) });
      track("compare", { source: "link" });
      return;
    }
    const username = v.replace(/^.*\/u\//, "").replace(/^@/, "");
    if (isSyncEnabled() && /^[a-z0-9_]{3,24}$/i.test(username)) {
      const r = await publicProfile(username);
      if (r) {
        setFriend({ name: r.profile.display_name || r.profile.username || username, entries: r.data.entries });
        track("compare", { source: "profile" });
        return;
      }
      setErr("No public profile with that username.");
      return;
    }
    setErr("That doesn't look like a Stamped share link.");
  };


  const me = hydrated ? mine : {};
  const both = COUNTRIES.filter((p) => isBeen(me[p.id]) && friend && isBeen(friend.entries[p.id]));
  const onlyMe = COUNTRIES.filter((p) => isBeen(me[p.id]) && !(friend && isBeen(friend.entries[p.id])));
  const onlyThem = friend ? COUNTRIES.filter((p) => isBeen(friend.entries[p.id]) && !isBeen(me[p.id])) : [];
  const theirWantsYouKnow = friend ? COUNTRIES.filter((p) => friend.entries[p.id]?.s === "want" && isBeen(me[p.id])) : [];

  const fill = (id: string) => {
    const a = isBeen(me[id]);
    const b = !!friend && isBeen(friend.entries[id]);
    return a && b ? "var(--violet)" : a ? "var(--visited)" : b ? "url(#hatch-only-them)" : "var(--land)";
  };

  return (
    <div className="grid gap-5">
      <PageTitle title="Compare with a friend" />
      <form
        className="paper-card grid gap-2 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          load(input);
        }}
      >
        <label htmlFor="cmp" className="label">
          Paste your friend&apos;s Stamped share link{syncOn ? " or username" : ""}
        </label>
        <div className="flex flex-wrap gap-2">
          <input id="cmp" className="field flex-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder="https://…/p#…" />
          <button className="btn btn-primary" type="submit">
            Compare
          </button>
        </div>
        <p role="alert" className="min-h-5 text-sm text-visited">
          {err}
        </p>
        <p className="text-sm text-ink-2">They can make a link from Share on their map. Nothing is uploaded: the link itself carries the list of countries.</p>
      </form>
      {!friend ? (
        <Empty title="Who's been further?">Paste a link above to overlay two maps and see where you&apos;ve both been, and where only one of you has.</Empty>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="paper-card p-3">
              <p className="font-display tnum text-4xl font-bold text-visited">{onlyMe.length + both.length}</p>
              <p className="text-sm">You</p>
            </div>
            <div className="paper-card p-3">
              <p className="font-display tnum text-4xl font-bold text-violet">{both.length}</p>
              <p className="text-sm">Both</p>
            </div>
            <div className="paper-card p-3">
              <p className="font-display tnum text-4xl font-bold text-want">{onlyThem.length + both.length}</p>
              <p className="text-sm">{friend.name}</p>
            </div>
          </div>
          <div className="paper-card overflow-hidden">
            <WorldMap fill={fill} onSelect={(id) => BY_ID.has(id) && open(id)} label={`Comparison map: you and ${friend.name}`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <List title="Both of you" items={both} color="var(--violet)" open={open} />
            <List title="Only you" items={onlyMe} color="var(--visited)" open={open} />
            <List title={`Only ${friend.name}`} items={onlyThem} color="var(--want)" open={open} />
          </div>
          {theirWantsYouKnow.length > 0 && <List title={`${friend.name} wants to go where you've been: give them tips`} items={theirWantsYouKnow} color="var(--gold)" open={open} />}
        </>
      )}
    </div>
  );
}
