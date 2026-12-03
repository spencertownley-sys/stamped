export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const REPO_URL = "https://github.com/spencertownley-sys/stamped";

/**
 * Host name(s) of the production site, where the built-in Supabase and PostHog projects switch on.
 * Comma-separated so an old and a new domain can both work during a domain move.
 */
export const PRODUCTION_HOSTS = (process.env.NEXT_PUBLIC_PRODUCTION_HOST || "stamped-murex.vercel.app")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

export function isProductionHost(host: string): boolean {
  return PRODUCTION_HOSTS.includes(host.toLowerCase());
}
