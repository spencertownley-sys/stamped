import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BY_ID, BY_SLUG, COUNTRIES, MONTHS, TERRITORIES, kindLabel } from "@/lib/places";
import { RARITY_LABEL } from "@/lib/stats";
import CountryActions from "@/components/CountryActions";

export function generateStaticParams() {
  return [...COUNTRIES, ...TERRITORIES].map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/countries/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = BY_SLUG.get(slug);
  if (!p) return {};
  const title = `${p.name}: travel facts, best time to visit and what to eat`;
  const desc = [p.fact, p.bestMonths ? `Best months: ${p.bestMonths.map((m) => MONTHS[m - 1]).join(", ")}.` : "", p.dish ? `Try ${p.dish}.` : ""].filter(Boolean).join(" ");
  return { title, description: desc || `${p.name} on Stamped, the country counter.`, alternates: { canonical: `/countries/${p.slug}` } };
}

export default async function Page({ params }: PageProps<"/countries/[slug]">) {
  const { slug } = await params;
  const p = BY_SLUG.get(slug);
  if (!p || (p.kind !== "country" && p.kind !== "territory")) notFound();
  const neighbours = p.borders.map((b) => BY_ID.get(b)).filter((x) => !!x);
  const sameRegion = COUNTRIES.filter((c) => c.subregion === p.subregion && c.id !== p.id).slice(0, 8);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": p.kind === "country" ? "Country" : "Place",
    name: p.name,
    alternateName: p.official,
    geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng },
    containedInPlace: { "@type": "Continent", name: p.continent },
  };
  const rows: [string, string | undefined][] = [
    ["Type", kindLabel(p)],
    ["Continent", `${p.continent} (${p.subregion})`],
    ["Capital", p.capital],
    ["Area", `${p.area.toLocaleString("en-US")} km²`],
    ["Languages", p.languages?.join(", ")],
    ["Currency", p.currency],
    ["Visitors", p.kind === "country" || p.kind === "territory" ? `${RARITY_LABEL[p.rarity]} (approximate)` : undefined],
  ];

  return (
    <article className="grid gap-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="text-sm text-ink-2">
        <Link href="/countries" className="underline">
          Countries
        </Link>{" "}
        / {p.continent} / {p.name}
      </nav>
      <header className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div>
          <p className="text-6xl leading-none" aria-hidden>
            {p.flag}
          </p>
          <h1 className="mt-2 text-[clamp(36px,5vw,56px)] font-bold">{p.name}</h1>
          {p.official && p.official !== p.name && <p className="text-ink-2">{p.official}</p>}
          {p.fact && <p className="mt-3 max-w-2xl text-lg">{p.fact}</p>}
        </div>
        <CountryActions id={p.id} />
      </header>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="paper-card p-5">
          <h2 className="text-2xl font-bold">At a glance</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
            {rows
              .filter((r) => r[1])
              .map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-ink-2">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
        </section>
        {p.bestMonths && (
          <section className="paper-card p-5">
            <h2 className="text-2xl font-bold">Best time to visit {p.name}</h2>
            <ol className="mt-3 grid grid-cols-6 gap-1 sm:grid-cols-12">
              {MONTHS.map((m, i) => {
                const good = p.bestMonths!.includes(i + 1);
                return (
                  <li key={m} className={`rounded py-2 text-center text-sm font-semibold ${good ? "bg-lived text-on-accent" : "bg-paper-2 text-ink-2"}`}>
                    <abbr title={`${m}${good ? ": a good month to go" : ""}`}>{m.slice(0, 3)}</abbr>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 text-[15px] text-ink-2">Generally the best months are {p.bestMonths.map((m) => MONTHS[m - 1]).join(", ")}, based on weather in the main travel regions.</p>
          </section>
        )}
        {p.dish && (
          <section className="paper-card p-5">
            <h2 className="text-2xl font-bold">What to eat</h2>
            <p className="mt-2 text-lg">
              <b>{p.dish}</b>: {p.dishNote}
            </p>
            <p className="mt-2 text-sm text-ink-2">
              Tick it off in your <Link href="/food" className="underline">food passport</Link>.
            </p>
          </section>
        )}
        {neighbours.length > 0 && (
          <section className="paper-card p-5">
            <h2 className="text-2xl font-bold">Neighbouring countries</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {neighbours.map((n) => (
                <li key={n.id}>
                  <Link href={`/countries/${n.slug}`} className="inline-block rounded-full border border-line px-3 py-1.5 hover:bg-paper-2">
                    {n.flag} {n.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {sameRegion.length > 0 && (
          <section className="paper-card p-5">
            <h2 className="text-2xl font-bold">More in {p.subregion}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {sameRegion.map((n) => (
                <li key={n.id}>
                  <Link href={`/countries/${n.slug}`} className="inline-block rounded-full border border-line px-3 py-1.5 hover:bg-paper-2">
                    {n.flag} {n.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
