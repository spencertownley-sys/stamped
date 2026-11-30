import type { Metadata } from "next";
import WhenToGo from "@/components/WhenToGo";

export const metadata: Metadata = { title: "Best time to go", description: "Which countries are at their best in each month, starting with your bucket list." };

export default function Page() {
  return <WhenToGo />;
}
