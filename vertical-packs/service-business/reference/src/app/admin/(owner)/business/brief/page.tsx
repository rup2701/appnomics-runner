import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { requireOwner } from "@/lib/session";
import { BRIEF_DOC } from "@/seed/business-data";

export default async function Brief() {
  await requireOwner();
  return (
    <article className="max-w-prose">
      <Link href="/admin/business" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary print:hidden"><ArrowLeft aria-hidden="true" className="size-5" />My business</Link>
      <h1 className="mt-2 font-display text-4xl font-semibold">Your brief</h1>
      <p className="mt-2 text-lg text-muted">What you approved{BRIEF_DOC.approved && ` on ${BRIEF_DOC.approved}`}. It stays as it was, so your site may have changed since.</p>
      {BRIEF_DOC.parts.map((p) => (
        <section key={p.heading} className="mt-7 border-t border-line pt-4">
          <h2 className="font-display text-xl font-medium">{p.heading}</h2>
          {p.lines.map((l) => <p key={l} className="mt-2">{l}</p>)}
        </section>
      ))}
    </article>
  );
}
