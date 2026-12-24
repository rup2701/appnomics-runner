import { ArrowLeft, Mail, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton, EditForm, Steps } from "@/components/admin/forms";
import { buttonVariants } from "@/components/ui/button";
import { fmtDate, getEntry, headline } from "@/lib/admin";
import { getSite } from "@/lib/data";
import { requireOwner } from "@/lib/session";
import { deleteEntry, markSeen, moveEntry, saveNote } from "../../../actions";

export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const found = await getEntry((await params).id);
  if (!found) notFound();
  const { entry, intake, events, others } = found;
  if (!entry.seenAt) await markSeen([entry.id]);
  const site = await getSite();
  const h = headline(entry.answers);
  const tel = entry.phone?.replace(/[^\d+]/g, "");
  const mail = `mailto:${encodeURIComponent(entry.email)}?subject=${encodeURIComponent(`Your ${intake.calledOne} to ${site?.name ?? "me"}`)}`;
  return (
    <>
      <Link href="/admin" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary"><ArrowLeft aria-hidden="true" className="size-5" />All {intake.calledMany}</Link>
      <h1 className="mt-2 break-words font-display text-4xl font-semibold">{h.title}</h1>
      <p className="mt-1 text-muted">
        Sent {fmtDate(entry.createdAt)}{entry.source !== "direct" && `, from ${entry.source}`}{entry.isSample && ". This is a made-up sample."}
        {others > 0 && <> · <Link className="font-semibold text-primary underline" href={`/admin?in=${intake.id}&q=${encodeURIComponent(entry.email)}`}>{others} more from this email</Link></>}
      </p>
      <section className="mt-6 rounded-3xl bg-tint p-5" aria-label="What to do">
        <Steps id={entry.id} step={entry.step} steps={intake.steps} move={moveEntry} />
        <p data-not-told className="mt-4">Your customer is not told when you press a step. Write or call to let them know.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {entry.email && <a href={mail} className={buttonVariants({ variant: "outline" })}><Mail aria-hidden="true" />Email</a>}
          {tel && <a href={`tel:${tel}`} className={buttonVariants({ variant: "outline" })}><Phone aria-hidden="true" />Call</a>}
          {tel && <a href={`sms:${tel}`} className={buttonVariants({ variant: "outline" })}><MessageSquare aria-hidden="true" />Text</a>}
        </div>
      </section>
      <dl className="mt-8">
        {entry.answers.map((a) => (
          <div key={a.key} className="border-t border-line py-4">
            <dt className="text-muted">{a.label}</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-lg font-semibold">{a.value || <span className="font-normal text-muted">No answer</span>}</dd>
          </div>
        ))}
      </dl>
      <section className="mt-8">
        <EditForm action={saveNote.bind(null, entry.id)} submit="Save note" fields={[{ kind: "textarea", name: "note", label: "Your private note", hint: "Only you can see this.", value: entry.note ?? "" }]} />
      </section>
      <section className="mt-10">
        <h2 className="font-display text-2xl font-medium">What happened</h2>
        <ul data-events className="mt-3 space-y-2">
          <li><span className="text-muted">{fmtDate(entry.createdAt)}</span> Sent</li>
          {events.map((e) => <li key={e.id}><span className="text-muted">{fmtDate(e.createdAt)}</span> {e.fromStep ? `${e.fromStep} to ${e.toStep}` : e.toStep}</li>)}
        </ul>
      </section>
      <div className="mt-10"><ConfirmButton action={deleteEntry.bind(null, entry.id)} label={`Delete this ${intake.calledOne}`} question={`Delete this ${intake.calledOne} for good? This cannot be undone.`} yes="Delete" /></div>
    </>
  );
}
