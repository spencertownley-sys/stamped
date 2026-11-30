"use client";
import SharedView from "./SharedView";
import { decode, payloadEntries } from "@/lib/share";
import { useHash } from "@/lib/hooks";
import { Empty } from "./ui";

export default function ShareLinkView() {
  const hash = useHash();
  if (hash === null) return <p className="text-ink-2">Opening the map…</p>;
  const p = hash ? decode(hash) : null;
  if (!p) return <Empty title="This share link didn't open">It may have been cut off when it was copied. Ask for the link again.</Empty>;
  return <SharedView name={p.n} entries={payloadEntries(p)} compareHref={`/compare#${hash}`} />;
}
