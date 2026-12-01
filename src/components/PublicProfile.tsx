"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import SharedView from "./SharedView";
import { Empty } from "./ui";
import { publicProfile, useSyncEnabled } from "@/lib/sync";
import { encode, toPayload } from "@/lib/share";
import type { AppData } from "@/lib/types";

export default function PublicProfile() {
  const { username } = useParams<{ username: string }>();
  const enabled = useSyncEnabled();
  const [state, setState] = useState<{ name: string; data: AppData } | null | undefined>(undefined);
  useEffect(() => {
    if (!enabled) return;
    publicProfile(decodeURIComponent(username))
      .then((r) => setState(r ? { name: r.profile.display_name || r.profile.username || username, data: r.data } : null))
      .catch(() => setState(null));
  }, [username, enabled]);
  if (enabled === false) return <Empty title="Profiles aren&apos;t available here">Public profiles only work on the live Stamped site.</Empty>;
  if (state === undefined) return <p className="text-ink-2">Opening @{username}…</p>;
  if (!state) return <Empty title="Profile not found">There is no public Stamped profile called @{username}, or it has been made private.</Empty>;
  return <SharedView name={state.name} entries={state.data.entries} compareHref={`/compare#${encode(toPayload(state.data.entries, state.name))}`} />;
}
