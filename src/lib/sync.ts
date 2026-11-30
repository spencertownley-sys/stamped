"use client";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { snapshot, useStore } from "./store";
import type { AppData } from "./types";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Accounts are optional: everything works as a guest. Sync turns on only when both env vars are set. */
export const syncEnabled = Boolean(URL && KEY);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient | null {
  if (!syncEnabled) return null;
  client ??= createClient(URL!, KEY!, { auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: true } });
  return client;
}

export function useUser(): { user: User | null; loading: boolean } {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(syncEnabled);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
    });
    const { data } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, loading };
}

export async function sendMagicLink(email: string): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "Sign-in isn't set up on this site.";
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/settings` } });
  return error?.message ?? null;
}

export async function signOut() {
  await supabase()?.auth.signOut();
}

/** Merge rule: the newer copy wins as a whole; on first sign-in, local guest data is kept if the account is empty. */
export async function pull(userId: string): Promise<"pulled" | "pushed" | "same"> {
  const sb = supabase()!;
  const { data, error } = await sb.from("travel_data").select("data, updated_at").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  const local = snapshot();
  const remote = data?.data as AppData | undefined;
  if (!remote || (local.updatedAt > (remote.updatedAt ?? 0) && Object.keys(local.entries).length)) {
    await push(userId);
    return "pushed";
  }
  if ((remote.updatedAt ?? 0) > local.updatedAt) {
    useStore.getState().replaceAll(remote);
    return "pulled";
  }
  return "same";
}

export async function push(userId: string) {
  const sb = supabase()!;
  const { error } = await sb.from("travel_data").upsert({ user_id: userId, data: snapshot(), updated_at: new Date().toISOString() });
  if (error) throw error;
}

/** Removes the synced copy and the profile. The sign-in record itself needs the project owner to remove. */
export async function deleteAccountData(userId: string): Promise<string | null> {
  const sb = supabase()!;
  const a = await sb.from("travel_data").delete().eq("user_id", userId);
  const b = await sb.from("profiles").delete().eq("id", userId);
  return a.error?.message ?? b.error?.message ?? null;
}

export interface Profile {
  username: string | null;
  display_name: string | null;
  is_public: boolean;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase()!.from("profiles").select("username, display_name, is_public").eq("id", userId).maybeSingle();
  return data;
}

export async function saveProfile(userId: string, p: Profile): Promise<string | null> {
  const { error } = await supabase()!.from("profiles").upsert({ id: userId, ...p });
  if (error?.code === "23505") return "That username is taken.";
  return error?.message ?? null;
}

export async function publicProfile(username: string): Promise<{ profile: Profile; data: AppData } | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.rpc("public_travel_record", { p_username: username.toLowerCase() });
  if (!data || !data.length) return null;
  const row = data[0] as { username: string; display_name: string | null; data: AppData };
  return { profile: { username: row.username, display_name: row.display_name, is_public: true }, data: row.data };
}

/** Keeps the account copy up to date while signed in: pull once, then push changes (debounced). */
export function useAutoSync(user: User | null) {
  const [state, setState] = useState<"idle" | "syncing" | "saved" | "error">("idle");
  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ready = false;
    pull(user.id)
      .then(() => {
        ready = true;
        setState("saved");
      })
      .catch(() => setState("error"));
    const unsub = useStore.subscribe((s, prev) => {
      if (!ready || s.updatedAt === prev.updatedAt) return;
      clearTimeout(timer);
      setState("syncing");
      timer = setTimeout(() => push(user.id).then(() => setState("saved")).catch(() => setState("error")), 1500);
    });
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [user]);
  return state;
}
