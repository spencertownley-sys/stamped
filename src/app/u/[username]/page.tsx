import type { Metadata } from "next";
import { Suspense } from "react";
import PublicProfile from "@/components/PublicProfile";

// Public profiles are reachable by link but kept out of search results.
export const metadata: Metadata = {
  title: "Traveller profile",
  description: "A public Stamped travel map.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<p className="text-ink-2">Opening profile…</p>}>
      <PublicProfile />
    </Suspense>
  );
}
