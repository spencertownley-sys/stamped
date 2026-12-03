"use client";
import posthog, { type BeforeSendFn } from "posthog-js";
import { isProductionHost } from "./site";

/**
 * The production site's PostHog project ("Stamped", project 780464). Project API keys are public by
 * design: they can only send events, never read data. It is used only on the production host
 * (NEXT_PUBLIC_PRODUCTION_HOST, default stamped-murex.vercel.app), so local development, previews and
 * forks send nothing. NEXT_PUBLIC_POSTHOG_KEY overrides it anywhere.
 */
const PRODUCTION_KEY = "phc_ze62cghkab5oT5hjwj6MocSRDo2tMePEV9cik5U8KFvU";

const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
let started = false;

export function analyticsKey(host: string): string | undefined {
  return process.env.NEXT_PUBLIC_POSTHOG_KEY || (isProductionHost(host) ? PRODUCTION_KEY : undefined);
}

/** Matches absolute URLs and root-relative paths, which is how PostHog stores page locations. */
const URL_LIKE = /^(https?:\/\/|\/)/;
/** Query parameters that must never leave the browser (the Supabase PKCE sign-in code). */
const SECRET_PARAMS = /([?&])(code|token|token_hash)=[^&#]*&?/g;

/**
 * Removes personal data from a URL before it is sent: the # fragment (share links carry a name, home
 * country and country lists there), public profile usernames in /u/<name>, and sign-in codes.
 */
export function sanitizeUrl(value: string): string {
  if (!URL_LIKE.test(value)) return value;
  const hash = value.indexOf("#");
  let out = hash === -1 ? value : value.slice(0, hash);
  out = out.replace(/\/u\/[^/?]+/, "/u/[username]");
  out = out.replace(SECRET_PARAMS, "$1").replace(/[?&]$/, "");
  return out;
}

function sanitizeProps(props: Record<string, unknown> | undefined) {
  if (!props) return;
  for (const [k, v] of Object.entries(props)) if (typeof v === "string") props[k] = sanitizeUrl(v);
}

/** PostHog `before_send` hook: scrubs every URL-like property, including $current_url, $pathname and $referrer. */
export const sanitizeEvent: BeforeSendFn = (event) => {
  if (!event) return event;
  sanitizeProps(event.properties);
  sanitizeProps(event.$set);
  sanitizeProps(event.$set_once);
  return event;
};

/**
 * Privacy-friendly analytics: no cookies or local storage (memory persistence), no person profiles,
 * no session recording, no autocapture, IPs discarded, and Do Not Track is respected.
 * Events never include country lists, notes or names: `sanitizeEvent` strips share-link fragments and
 * profile usernames from every URL before it leaves the browser.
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
    before_send: sanitizeEvent,
  });
}

export function track(event: string, props?: Record<string, string | number | boolean>) {
  if (!started) return;
  posthog.capture(event, props);
}
