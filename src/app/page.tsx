import type { Metadata } from "next";
import MapHome from "@/components/MapHome";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Stamped", images: ["/og.png"], url: "/" },
};

export default function Home() {
  return <MapHome />;
}
