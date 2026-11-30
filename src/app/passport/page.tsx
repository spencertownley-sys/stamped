import type { Metadata } from "next";
import PassportBook from "@/components/PassportBook";

export const metadata: Metadata = { title: "Passport stamp book", description: "A passport filled with a generated entry stamp for every place you've been." };

export default function Page() {
  return <PassportBook />;
}
