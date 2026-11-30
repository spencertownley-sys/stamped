import type { Metadata } from "next";
import TripJournal from "@/components/TripJournal";

export const metadata: Metadata = { title: "Trip journal", description: "Log trips with dates, stops and a route line on the map." };

export default function Page() {
  return <TripJournal />;
}
