import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stamped: count your countries",
    short_name: "Stamped",
    description: "Count the countries, islands, US states and Canadian provinces you've visited.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f1e6",
    theme_color: "#5b1a24",
    categories: ["travel", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Checklist", url: "/list" },
      { name: "Swipe deck", url: "/swipe" },
      { name: "Stats", url: "/stats" },
    ],
  };
}
