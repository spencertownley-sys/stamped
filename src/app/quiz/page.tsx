import type { Metadata } from "next";
import Quiz from "@/components/Quiz";

export const metadata: Metadata = { title: "Flag and map quiz", description: "Learn the countries you haven't visited yet with a quick flag or map quiz." };

export default function Page() {
  return <Quiz />;
}
