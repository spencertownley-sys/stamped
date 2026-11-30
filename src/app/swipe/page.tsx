import type { Metadata } from "next";
import SwipeDeck from "@/components/SwipeDeck";

export const metadata: Metadata = { title: "Swipe deck", description: "Sort the world one card at a time: been there, want to go, or not yet." };

export default function Page() {
  return <SwipeDeck />;
}
