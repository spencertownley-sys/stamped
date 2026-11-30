import type { MetadataRoute } from "next";
import { COUNTRIES, TERRITORIES } from "@/lib/places";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/list", "/swipe", "/globe", "/countries", "/when", "/food", "/islands", "/quiz", "/about"].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.7 }));
  const places = [...COUNTRIES, ...TERRITORIES].map((p) => ({ url: `${SITE_URL}/countries/${p.slug}`, changeFrequency: "yearly" as const, priority: p.kind === "country" ? 0.6 : 0.4 }));
  return [...pages, ...places];
}
