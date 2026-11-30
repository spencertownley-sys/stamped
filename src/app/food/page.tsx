import type { Metadata } from "next";
import FoodPassport from "@/components/FoodPassport";

export const metadata: Metadata = { title: "Food passport", description: "One signature dish for every country. Tick the ones you've tried." };

export default function Page() {
  return <FoodPassport />;
}
