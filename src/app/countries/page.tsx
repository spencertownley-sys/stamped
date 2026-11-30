import type { Metadata } from "next";
import Link from "next/link";
import { CONTINENTS, COUNTRIES, COUNTRY_TOTAL, TERRITORIES } from "@/lib/places";

export const metadata: Metadata = {
  title: "How many countries are there? Every country by continent",
  description: `There are ${COUNTRY_TOTAL} countries: 193 UN members plus Vatican City and Palestine. See how many countries are in each continent, plus ${TERRITORIES.length} territories counted separately.`,
  alternates: { canonical: "/countries" },
};

export default function Page() {
  const groups = CONTINENTS.filter((c) => c !== "Antarctica").map((c) => ({ c, list: COUNTRIES.filter((p) => p.continent === c) }));
  return (
    <article className="grid gap-6">
      <header className="max-w-3xl">
        <h1 className="text-[clamp(34px,5vw,52px)] font-bold">How many countries are there?</h1>
        <p className="mt-3 text-lg">
          Stamped counts <b>{COUNTRY_TOTAL} countries</b>: the 193 member states of the United Nations, plus its two observer states, Vatican City and Palestine. Places such as Greenland, Puerto Rico, Hong Kong and Taiwan are listed as territories and counted separately, so nothing gets lost either way.
        </p>
      </header>
      <section aria-label="Countries per continent" className="grid grid-cols-[repeat(auto-fit,minmax(9em,1fr))] gap-3">
        {groups.map((g) => (
          <a key={g.c} href={`#${g.c.toLowerCase().replace(/ /g, "-")}`} className="paper-card p-4 hover:border-ink">
            <p className="font-display tnum text-4xl font-bold text-visited">{g.list.length}</p>
            <p className="font-semibold">in {g.c}</p>
          </a>
        ))}
      </section>
      {groups.map((g) => (
        <section key={g.c} id={g.c.toLowerCase().replace(/ /g, "-")} className="paper-card p-5">
          <h2 className="text-3xl font-bold">
            How many countries are in {g.c}? {g.list.length}
          </h2>
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(13em,1fr))] gap-x-4 gap-y-1">
            {g.list.map((p) => (
              <li key={p.id}>
                <Link href={`/countries/${p.slug}`} className="flex items-center gap-2 rounded px-1 py-1.5 hover:bg-paper-2">
                  <span aria-hidden>{p.flag}</span>
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="paper-card p-5">
        <h2 className="text-3xl font-bold">Territories and other places ({TERRITORIES.length})</h2>
        <p className="mt-2 text-ink-2">Dependent territories, autonomous regions and partly recognised places, counted on their own in Stamped.</p>
        <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(13em,1fr))] gap-x-4 gap-y-1">
          {TERRITORIES.map((p) => (
            <li key={p.id}>
              <Link href={`/countries/${p.slug}`} className="flex items-center gap-2 rounded px-1 py-1.5 hover:bg-paper-2">
                <span aria-hidden>{p.flag}</span>
                {p.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
