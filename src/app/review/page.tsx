import type { Metadata } from "next";
import YearInReview from "@/components/YearInReview";

export const metadata: Metadata = { title: "Year in review", description: "Your year of travel as a story: new countries, continents, farthest point and rarest stamp." };

export default function Page() {
  return <YearInReview />;
}
