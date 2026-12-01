"use client";
import posthog from "posthog-js";

/**
 * The production site's PostHog project ("Stamped", project 780464). Project API keys are public by
 * design: they can only send events, never read data. It is used only on the production host, so
 * local development, previews and forks send nothing. NEXT_PUBLIC_POSTHOG_KEY overrides it anywhere.
 */
const PRODUCTION_HOST = "stamped-murex.vercel.app";
const PRODUCTION_KEY = "phc_ze62cghkab5oT5hjwj6MocSRDo2tMePEV9cik5U8KFvU";

const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
let started = false;

export function analyticsKey(host: string): string | undefined {
  return process.env.NEXT_PUBLIC_POSTHOG_KEY || (host === PRODUCTION_HOST ? PRODUCTION_KEY : undefined);
}

/**
 * Privacy-friendly analytics: no cookies or local storage (memory persistence), no person profiles,
 * no session recording, no autocapture, IPs discarded, and Do Not Track is respected.
 * Events never include country lists, notes or names.
 */
export function initAnalytics() {
  if (started || typeof window === "undefined") return;
  const key = analyticsKey(window.location.host);
  if (!key || navigator.doNotTrack === "1") return;
  started = true;
  posthog.init(key, {
    api_host: HOST,
    persistence: "memory",
    person_profiles: "never",
    disable_session_recording: true,
    disable_surveys: true,
    autocapture: false,
    capture_pageview: "history_change",
    capture_pageleave: false,
    ip: false,
    respect_dnt: true,
  });
}

export function track(event: string, props?: Record<string, string | number | boolean>) {
  if (!started) return;
  posthog.capture(event, props);
}
