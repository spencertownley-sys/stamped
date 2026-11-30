"use client";
import { useEffect, useRef, useState } from "react";
import { useGeo, useUi } from "@/lib/hooks";
import { canvasToBlob, renderShareImage, type ImageFormat } from "@/lib/shareImage";
import { shareUrl, toPayload } from "@/lib/share";
import { useStore } from "@/lib/store";
import { track } from "@/lib/analytics";

export default function ShareDialog() {
  const open = useUi((s) => s.shareOpen);
  const setOpen = useUi((s) => s.setShareOpen);
  const entries = useStore((s) => s.entries);
  const settings = useStore((s) => s.settings);
  const world = useGeo("world", open);
  const [format, setFormat] = useState<ImageFormat>("square");
  const [img, setImg] = useState<string>("");
  const [msg, setMsg] = useState("");
  const blobRef = useRef<Blob | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const link = typeof window !== "undefined" ? shareUrl(window.location.origin, toPayload(entries, settings.name, settings.home)) : "";

  useEffect(() => {
    if (!open || !world?.length) return;
    let url = "";
    const canvas = renderShareImage(world, entries, settings.name, format);
    canvasToBlob(canvas).then((b) => {
      blobRef.current = b;
      url = URL.createObjectURL(b);
      setImg(url);
    });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, world, entries, settings.name, format]);

  useEffect(() => {
    if (!open) return;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  if (!open) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setMsg("Link copied.");
      track("share_link_copied");
    } catch {
      setMsg("Copy was blocked. Select the link and copy it.");
    }
  };
  const nativeShare = async () => {
    const b = blobRef.current;
    if (!b) return;
    const file = new File([b], "stamped-map.png", { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My Stamped map", text: link });
        track("share_image", { method: "native", format });
        return;
      }
    } catch {
      return;
    }
    setMsg("Sharing isn't supported here. Use Download instead.");
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="presentation">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close" onClick={() => setOpen(false)} />
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="share-title" className="paper-card relative max-h-[92svh] w-full max-w-3xl overflow-y-auto p-5 outline-none">
        <div className="flex items-center justify-between gap-3">
          <h2 id="share-title" className="text-3xl font-bold">
            Share your map
          </h2>
          <button type="button" className="btn btn-quiet h-11 w-11 p-0 text-xl" onClick={() => setOpen(false)} aria-label="Close share dialog">
            ×
          </button>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid place-items-center rounded-xl bg-paper-2 p-3">
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} alt="Preview of your share image" className={`rounded-lg shadow ${format === "story" ? "max-h-[420px]" : "max-h-[320px]"}`} />
            ) : (
              <p className="py-20 text-ink-2">Printing your image…</p>
            )}
          </div>
          <div className="grid content-start gap-4">
            <fieldset>
              <legend className="label mb-2">Image size</legend>
              <div className="flex gap-2">
                {(["square", "story"] as const).map((f) => (
                  <button key={f} type="button" aria-pressed={format === f} className={`btn ${format === f ? "bg-ink text-paper" : "btn-quiet"}`} onClick={() => setFormat(f)}>
                    {f === "square" ? "Post 1:1" : "Story 9:16"}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <a className="btn btn-primary" href={img || undefined} download={`stamped-${format}.png`} onClick={() => track("share_image", { method: "download", format })}>
                Download image
              </a>
              <button type="button" className="btn" onClick={nativeShare}>
                Share…
              </button>
            </div>
            <div>
              <label className="label" htmlFor="share-link">
                Share link (anyone with it sees your map, not your notes)
              </label>
              <div className="mt-1 flex gap-2">
                <input id="share-link" className="field text-sm" readOnly value={link} onFocus={(e) => e.target.select()} />
                <button type="button" className="btn" onClick={copy}>
                  Copy
                </button>
              </div>
            </div>
            <p role="status" className="min-h-6 text-sm text-ink-2">
              {msg}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
