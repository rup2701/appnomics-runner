import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/session";
import { RESEARCH } from "@/seed/research-data";

const h2 = "font-display text-2xl font-medium";
const link = "font-semibold text-primary underline underline-offset-4";

export default async function Research() {
  await requireOwner();
  const R = RESEARCH;
  if (!R) notFound();
  return (
    <article>
      <Link href="/admin/business" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary print:hidden"><ArrowLeft aria-hidden="true" className="size-5" />My business</Link>
      <h1 className="mt-2 font-display text-4xl font-semibold">{R.title}</h1>
      <p className="mt-2 max-w-prose text-lg text-muted">{R.question}</p>
      <p className="mt-2 max-w-prose text-muted">Checked on each business&apos;s own website on {R.checked}.</p>

      <section data-noticed className="mt-8 rounded-3xl bg-tint p-6" aria-labelledby="noticed">
        <h2 id="noticed" className={h2}>Worth thinking about</h2>
        <p className="mt-1 text-muted">How your site compared on {R.checked}.</p>
        <ul className="mt-3 max-w-prose list-disc space-y-2 pl-6">{R.noticed.map((l) => <li key={l}>{l}</li>)}</ul>
        <p className="mt-4 flex flex-wrap gap-x-6"><Link href="/admin/services" className={`${link} flex min-h-11 items-center`}>Change your services</Link><Link href="/admin/form" className={`${link} flex min-h-11 items-center`}>Change your form</Link></p>
      </section>

      {R.businesses.map((b) => (
        <section key={b.name} data-business className="mt-10" aria-label={b.name}>
          <h2 className={h2}>{b.name}</h2>
          <p className="mt-1 text-muted">{b.why}</p>
          <dl className="mt-3">
            {b.facts.map(([k, v]) => <div key={k} className="grid gap-x-6 border-t border-line py-3 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">{k}</dt><dd className="max-w-prose">{v}</dd></div>)}
          </dl>
          <p className="flex flex-wrap items-center gap-x-5 border-t border-line pt-1"><span className="text-muted">Where this is from</span>{b.links.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={`${b.name}: ${label}, opens in a new tab`} className={`${link} flex min-h-11 items-center`}>{label}</a>)}</p>
        </section>
      ))}

      {R.later.length > 0 && <section className="mt-10" aria-labelledby="later">
        <h2 id="later" className={h2}>Ideas for later</h2>
        <p className="mt-1 text-muted">None of these is on your site.</p>
        <ul className="mt-3 list-disc space-y-1 pl-6">{R.later.map((l) => <li key={l}>{l}</li>)}</ul>
      </section>}
      <p className="mt-10 max-w-prose border-t border-line pt-4 text-muted">{R.limits}</p>
    </article>
  );
}
