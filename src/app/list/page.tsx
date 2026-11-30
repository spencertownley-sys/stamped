import type { Metadata } from "next";
import PlaceList from "@/components/PlaceList";

export const metadata: Metadata = { title: "Country checklist", description: "Every country, territory, US state and Canadian province in a searchable checklist grouped by continent." };

export default function Page() {
  return <PlaceList />;
}
