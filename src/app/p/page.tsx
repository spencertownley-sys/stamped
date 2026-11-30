import type { Metadata } from "next";
import ShareLinkView from "@/components/ShareLinkView";

export const metadata: Metadata = { title: "Shared map", description: "A travel map shared from Stamped.", robots: { index: false } };

export default function Page() {
  return <ShareLinkView />;
}
