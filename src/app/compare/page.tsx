import type { Metadata } from "next";
import Compare from "@/components/Compare";

export const metadata: Metadata = { title: "Compare with a friend", description: "Overlay two travel maps and see where you've both been." };

export default function Page() {
  return <Compare />;
}
