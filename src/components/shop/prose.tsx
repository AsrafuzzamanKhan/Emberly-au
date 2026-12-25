export function Prose({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 pt-10">
      <h1 className="text-[2.2rem] leading-tight md:text-[2.8rem]">{title}</h1>
      {updated && <p className="mt-2 text-[14px] text-muted">Last updated {updated}</p>}
      <div className="mt-4 rounded-[4px] bg-marigold-soft p-4 text-[14px] text-ink-2">
        Template wording to get you started. Have it checked against your actual policies before launch. This is not legal advice.
      </div>
      <div className="prose-store mt-8 space-y-5 text-[16px] leading-[1.7] text-ink-2 [&_h2]:mt-10 [&_h2]:text-[1.4rem] [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_a]:text-brand [&_a]:underline [&_table]:w-full [&_td]:border-b [&_td]:border-line [&_td]:py-2 [&_th]:border-b [&_th]:border-ink [&_th]:py-2 [&_th]:text-left [&_th]:text-ink">
        {children}
      </div>
    </article>
  );
}
