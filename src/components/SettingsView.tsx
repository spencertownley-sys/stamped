"use client";
import { useEffect, useRef, useState } from "react";
import { PageTitle } from "./ui";
import { useHydrated } from "@/lib/hooks";
import { snapshot, useStore } from "@/lib/store";
import { COUNTRIES } from "@/lib/places";
import { deleteAccountData, getProfile, saveProfile, sendMagicLink, signOut, useSyncEnabled, useUser, type Profile } from "@/lib/sync";
import type { AppData } from "@/lib/types";
import { track } from "@/lib/analytics";

function Account() {
  const { user, loading } = useUser();
  const syncOn = useSyncEnabled();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [profile, setProfile] = useState<Profile>({ username: "", display_name: "", is_public: false });
  useEffect(() => {
    if (user) getProfile(user.id).then((p) => p && setProfile({ username: p.username ?? "", display_name: p.display_name ?? "", is_public: p.is_public }));
  }, [user]);

  if (!syncOn)
    return (
      <p className="text-ink-2">
        Sign-in and sync aren&apos;t switched on for this copy of Stamped yet. Your map is saved in this browser. To move it to another device, use Export below and Import there, or share a link.
      </p>
    );
  if (loading) return <p className="text-ink-2">Checking sign-in…</p>;
  if (!user)
    return (
      <form
        className="grid max-w-md gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setMsg("Sending…");
          const err = await sendMagicLink(email);
          setMsg(err ?? "Check your email for a sign-in link and open it in this browser. Your map here will be saved to your account.");
        }}
      >
        <p className="text-ink-2">Optional. Sign in to back up your map, use it on other devices, and get a public profile link.</p>
        <label className="grid gap-1">
          <span className="label">Email</span>
          <input className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button className="btn btn-primary justify-self-start" type="submit">
          Email me a sign-in link
        </button>
        <p role="status" className="text-sm text-ink-2">
          {msg}
        </p>
      </form>
    );
  const url = profile.username ? `${window.location.origin}/u/${profile.username}` : "";
  return (
    <div className="grid gap-4">
      <p>
        Signed in as <b>{user.email}</b>. Your map syncs automatically.
      </p>
      <form
        className="grid max-w-md gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (profile.username && !/^[a-z0-9_]{3,24}$/.test(profile.username)) return setMsg("Usernames are 3 to 24 lowercase letters, numbers or underscores.");
          const err = await saveProfile(user.id, { ...profile, username: profile.username || null, display_name: profile.display_name || null });
          setMsg(err ?? "Profile saved.");
        }}
      >
        <label className="grid gap-1">
          <span className="label">Username</span>
          <input className="field" value={profile.username ?? ""} onChange={(e) => setProfile({ ...profile, username: e.target.value.toLowerCase() })} placeholder="sam_travels" />
        </label>
        <label className="grid gap-1">
          <span className="label">Display name</span>
          <input className="field" value={profile.display_name ?? ""} maxLength={40} onChange={(e) => setProfile({ ...profile, display_name: e.target.value })} />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="h-5 w-5" checked={profile.is_public} onChange={(e) => setProfile({ ...profile, is_public: e.target.checked })} />
          Public profile (shows your map and counts, never your notes)
        </label>
        {profile.is_public && url && (
          <p className="text-sm">
            Your link: <a className="text-want underline" href={url}>{url}</a>
          </p>
        )}
        <div className="flex gap-2">
          <button className="btn btn-primary" type="submit">
            Save profile
          </button>
          <button className="btn btn-quiet" type="button" onClick={() => signOut()}>
            Sign out
          </button>
          {confirmDelete ? (
            <button
              className="btn btn-primary"
              type="button"
              onClick={async () => {
                const err = await deleteAccountData(user.id);
                setConfirmDelete(false);
                if (err) return setMsg(err);
                await signOut();
                setMsg("Your synced map and profile were deleted. The copy in this browser is untouched.");
              }}
            >
              Yes, delete synced data
            </button>
          ) : (
            <button className="btn btn-quiet" type="button" onClick={() => setConfirmDelete(true)}>
              Delete account data
            </button>
          )}
        </div>
        <p role="status" className="text-sm text-ink-2">
          {msg}
        </p>
      </form>
    </div>
  );
}

export default function SettingsView() {
  const hydrated = useHydrated();
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const replaceAll = useStore((s) => s.replaceAll);
  const reset = useStore((s) => s.reset);
  const [msg, setMsg] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [exportUrl, setExportUrl] = useState("");

  const makeExport = () => {
    track("data_export");
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], { type: "application/json" });
    if (exportUrl) URL.revokeObjectURL(exportUrl);
    setExportUrl(URL.createObjectURL(blob));
  };

  if (!hydrated) return null;
  return (
    <div className="grid gap-6">
      <PageTitle title="Settings" />
      <section className="paper-card grid gap-4 p-5">
        <h2 className="text-2xl font-bold">You</h2>
        <div className="grid max-w-xl gap-3 sm:grid-cols-2">
          <label className="grid gap-1">
            <span className="label">Name on your passport and share image</span>
            <input className="field" maxLength={40} value={settings.name ?? ""} onChange={(e) => setSettings({ name: e.target.value || undefined })} />
          </label>
          <label className="grid gap-1">
            <span className="label">Home country</span>
            <select className="field" value={settings.home ?? ""} onChange={(e) => setSettings({ home: e.target.value || undefined })}>
              <option value="">Choose…</option>
              {COUNTRIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <section className="paper-card grid gap-3 p-5">
        <h2 className="text-2xl font-bold">What to count</h2>
        <p className="text-ink-2">Stamped counts the 195 countries: the 193 UN members plus Vatican City and Palestine. Everything else is counted on its own.</p>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={settings.showTerritories} onChange={(e) => setSettings({ showTerritories: e.target.checked })} />
          Show territories and islands (Greenland, Puerto Rico, Hong Kong…) as a second count
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={settings.showSubnational} onChange={(e) => setSettings({ showSubnational: e.target.checked })} />
          Count US states and Canadian provinces
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="h-5 w-5" checked={settings.quickTap} onChange={(e) => setSettings({ quickTap: e.target.checked })} />
          Quick tap on the map (each tap cycles Visited, Want to go, Lived, none)
        </label>
      </section>
      <section className="paper-card grid gap-3 p-5">
        <h2 className="text-2xl font-bold">Account and sync</h2>
        <Account />
      </section>
      <section className="paper-card grid gap-3 p-5">
        <h2 className="text-2xl font-bold">Your data</h2>
        <p className="text-ink-2">Everything lives in this browser unless you sign in. Export a file to keep a backup or move devices.</p>
        <div className="flex flex-wrap gap-2">
          {exportUrl ? (
            <a className="btn btn-primary" href={exportUrl} download="stamped-backup.json">
              Download backup
            </a>
          ) : (
            <button type="button" className="btn" onClick={makeExport}>
              Export my data
            </button>
          )}
          <button type="button" className="btn" onClick={() => file.current?.click()}>
            Import a backup
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const d = JSON.parse(await f.text()) as AppData;
                if (d.version !== 1 || typeof d.entries !== "object") throw new Error();
                replaceAll({ ...d, updatedAt: Date.now() });
                setMsg(`Imported ${Object.keys(d.entries).length} places.`);
              } catch {
                setMsg("That file isn't a Stamped backup.");
              }
              e.target.value = "";
            }}
          />
          {confirmReset ? (
            <>
              <button type="button" className="btn btn-primary" onClick={() => (reset(), setConfirmReset(false), setMsg("Your map has been cleared."))}>
                Yes, clear everything
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(true)}>
              Clear my map
            </button>
          )}
        </div>
        <p role="status" className="text-sm text-ink-2">
          {msg}
        </p>
      </section>
    </div>
  );
}
