import type { Metadata } from "next";
import TimelineReplay from "@/components/TimelineReplay";

export const metadata: Metadata = { title: "Timeline replay", description: "Watch your travel map fill in year by year." };

export default function Page() {
  return <TimelineReplay />;
}
