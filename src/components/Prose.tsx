export default function Prose({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <article className="paper-card mx-auto max-w-3xl p-6 sm:p-10">
      <h1 className="text-[clamp(34px,5vw,48px)] font-bold">{title}</h1>
      {updated && <p className="mt-1 text-sm text-ink-2">Last updated {updated}</p>}
      <div className="mt-6 grid gap-4 text-[17px] leading-relaxed [&_a]:text-want [&_a]:underline [&_h2]:mt-4 [&_h2]:text-2xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc">{children}</div>
    </article>
  );
}
