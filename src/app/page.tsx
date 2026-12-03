import type { Metadata } from "next";
import MapHome from "@/components/MapHome";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Stamped", images: ["/og.png"], url: "/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Stamped",
  url: `${SITE_URL}/`,
  description:
    "Tap a map, tick a list or swipe through cards to count the countries, islands, US states and Canadian provinces you've visited. Free, no sign-up needed.",
  applicationCategory: "TravelApplication",
  operatingSystem: "Any (web browser)",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <MapHome />
    </>
  );
}
