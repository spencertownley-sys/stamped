import type { Metadata } from "next";
import Globe from "@/components/Globe";

export const metadata: Metadata = { title: "3D globe", description: "Spin a 3D globe and tap the countries you've visited." };

export default function Page() {
  return <Globe />;
}
