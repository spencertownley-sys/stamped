import type { Metadata } from "next";
import IslandCollector from "@/components/IslandCollector";

export const metadata: Metadata = { title: "Island collector", description: "Collect the world's microstates and small island nations." };

export default function Page() {
  return <IslandCollector />;
}
