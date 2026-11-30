import type { Metadata } from "next";
import { Suspense } from "react";
import PublicProfile from "@/components/PublicProfile";

export const metadata: Metadata = { title: "Traveller profile", description: "A public Stamped travel map." };

export default function Page() {
  return (
    <Suspense fallback={<p className="text-ink-2">Opening profile…</p>}>
      <PublicProfile />
    </Suspense>
  );
}
