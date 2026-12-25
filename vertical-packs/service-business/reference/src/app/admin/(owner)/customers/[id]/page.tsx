import { ArrowLeft, Mail, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SampleTag, spanOf } from "@/components/admin/days";
import { EditForm } from "@/components/admin/forms";
import { buttonVariants } from "@/components/ui/button";
import { fmtDate, getIntakes } from "@/lib/admin";
import { getCustomer } from "@/lib/business";
import { requireOwner } from "@/lib/session";
import { saveCustomer } from "../../../actions";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const { id } = await params;
  const [c, intakes] = await Promise.all([getCustomer(id), getIntakes()]);
  if (!c) notFound();
  const tel = c.phone?.replace(/[^\d+]/g, "");
  const many = intakes.length === 1 ? intakes[0].calledMany : "messages";
  return (
    <>
      <Link href="/admin/customers" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary"><ArrowLeft aria-hidden="true" className="size-5" />All customers</Link>
      <h1 className="mt-2 break-words font-display text-4xl font-semibold">{c.name || c.about || c.email}</h1>
      <p className="mt-1 flex flex-wrap items-center gap-2 break-all text-muted">{c.name && c.about && <span>with {c.about} ·</span>}{c.email}{c.phone && <span>· {c.phone}</span>}{c.isSample && <SampleTag />}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={`mailto:${encodeURIComponent(c.email)}`} className={buttonVariants({ variant: "outline" })}><Mail aria-hidden="true" />Email</a>
        {tel && <a href={`tel:${tel}`} className={buttonVariants({ variant: "outline" })}><Phone aria-hidden="true" />Call</a>}
        {tel && <a href={`sms:${tel}`} className={buttonVariants({ variant: "outline" })}><MessageSquare aria-hidden="true" />Text</a>}
      </div>

      <section className="mt-8 rounded-3xl bg-tint p-5" aria-label="Your notes">
        <EditForm action={saveCustomer.bind(null, c.latest.id)} submit="Save" fields={[
          { kind: "text", name: "name", label: "Their name", hint: "How you want to see them here.", value: c.name },
          { kind: "textarea", name: "note", label: "Your private notes", hint: "What you want to remember next time. Only you can see this.", value: c.note },
        ]} />
      </section>

      <section className="mt-10" aria-labelledby="history">
        <h2 id="history" className="font-display text-2xl font-medium">Their {many}</h2>
        <ul className="mt-4 space-y-3">
          {c.list.map(({ entry, service, days }) => (
            <li key={entry.id}>
              <Link data-past href={`/admin/entries/${entry.id}`} className="block rounded-2xl border-2 border-line bg-surface p-4 hover:border-primary">
                <span className="flex flex-wrap items-center gap-x-3"><span className="break-words text-lg font-semibold">{service || fmtDate(entry.createdAt)}</span><span className="ml-auto text-muted">{entry.step}</span></span>
                <span className="block text-muted">{days.length ? days.map(spanOf).join(" · ") : `Sent ${fmtDate(entry.createdAt)}, no day set`}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="told">
        <h2 id="told" className="font-display text-2xl font-medium">What they told you last</h2>
        <dl className="mt-3">
          {c.latest.answers.filter((a) => a.value && !["email", "phone"].includes(a.key)).map((a) => (
            <div key={a.key} className="border-t border-line py-3"><dt className="text-muted">{a.label}</dt><dd className="whitespace-pre-wrap break-words font-semibold">{a.value}</dd></div>
          ))}
        </dl>
      </section>
    </>
  );
}
