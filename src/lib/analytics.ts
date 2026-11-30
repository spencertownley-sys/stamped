"use client";
import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
let started = false;

/**
 * Privacy-friendly analytics: off unless NEXT_PUBLIC_POSTHOG_KEY is set, no cookies
 * (memory persistence), no person profiles, no session recording, no autocapture of inputs,
 * and Do Not Track is respected. Events never include country lists, notes or names.
 */
export function initAnalytics() {
  if (started || !KEY || typeof window === "undefined") return;
  if (navigator.doNotTrack === "1") return;
  started = true;
  posthog.init(KEY, {
    api_host: HOST,
    persistence: "memory",
    person_profiles: "never",
    disable_session_recording: true,
    autocapture: false,
    capture_pageview: "history_change",
    capture_pageleave: false,
    ip: false,
    respect_dnt: true,
  } as Parameters<typeof posthog.init>[1]);
}

export function track(event: string, props?: Record<string, string | number | boolean>) {
  if (!started) return;
  posthog.capture(event, props);
}
