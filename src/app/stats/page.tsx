import type { Metadata } from "next";
import StatsView from "@/components/StatsView";

export const metadata: Metadata = { title: "Travel stats", description: "Countries visited, share of the world and its land, continent progress, rarity score, badges and goals." };

export default function Page() {
  return <StatsView />;
}
