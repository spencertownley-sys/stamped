"use client";
import { useHydrated } from "@/lib/hooks";
import Silhouette from "./Silhouette";
import { StatusButtons } from "./ui";

export default function CountryActions({ id }: { id: string }) {
  const hydrated = useHydrated();
  return (
    <div className="paper-card grid justify-items-center gap-3 p-4">
      <Silhouette id={id} size={180} />
      {hydrated ? <StatusButtons id={id} size="sm" /> : <div className="h-9" />}
    </div>
  );
}
