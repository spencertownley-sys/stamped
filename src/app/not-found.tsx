import Link from "next/link";

export default function NotFound() {
  return (
    <div className="paper-card guilloche mx-auto mt-10 max-w-xl p-10 text-center">
      <p className="stamp-text inline-block -rotate-6 rounded-lg border-4 border-visited px-4 py-1 text-3xl text-visited">Entry refused</p>
      <h1 className="mt-6 text-4xl font-bold">This page isn&apos;t on the map</h1>
      <p className="mt-2 text-ink-2">The link may be old or mistyped.</p>
      <Link href="/" className="btn btn-primary mt-6">
        Back to my map
      </Link>
    </div>
  );
}
