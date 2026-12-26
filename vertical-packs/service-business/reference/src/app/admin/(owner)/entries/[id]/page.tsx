import { ArrowLeft, Mail, MessageSquare, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton, EditForm, Steps } from "@/components/admin/forms";
import { buttonVariants } from "@/components/ui/button";
import { fmtDate, getEntry, headline } from "@/lib/admin";
import { DayItem } from "@/components/admin/days";
import { isAgreed, isList, visitsFor } from "@/lib/business";
import { getSite } from "@/lib/data";
import { requireOwner } from "@/lib/session";
import { addVisit, deleteEntry, markSeen, moveEntry, saveNote } from "../../../actions";

export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwner();
  const found = await getEntry((await params).id);
  if (!found) notFound();
  const { entry, intake, events, others } = found;
  if (!entry.seenAt) await markSeen([entry.id]);
  const site = await getSite();
  const days = await visitsFor(entry.id);
  const agreed = !isList(intake) && isAgreed(intake.steps, entry.step);
  const h = headline(entry.answers);
  const tel = entry.phone?.replace(/[^\d+]/g, "");
  const mail = `mailto:${encodeURIComponent(entry.email)}?subject=${encodeURIComponent(`Your ${intake.calledOne} to ${site?.name ?? "me"}`)}`;
  return (
    <>
      <Link href="/admin/requests" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary"><ArrowLeft aria-hidden="true" className="size-5" />All {intake.calledMany}</Link>
      <h1 className="mt-2 break-words font-display text-4xl font-semibold">{h.title}</h1>
      <p className="mt-1 text-muted">
        Sent {fmtDate(entry.createdAt)}{entry.source !== "direct" && `, from ${entry.source}`}{entry.isSample && ". This is a made-up sample."}
        {" · "}<Link data-customer className="font-semibold text-primary underline" href={`/admin/customers/${entry.id}`}>{others > 0 ? `See this customer, ${others} more from them` : "See this customer"}</Link>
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
      {(agreed || days.length > 0) && (
        <section data-when className="mt-8" aria-labelledby="when">
          <h2 id="when" className="font-display text-2xl font-medium">When is it?</h2>
          <p className="mt-1 text-muted">{agreed ? "Add the day you agreed on, and it goes on your Coming up list. Only you see it." : `These days are not on your Coming up list while this ${intake.calledOne} is in ${entry.step}.`}</p>
          {days.length > 0 && <ul className="mt-4">{days.map((v) => <DayItem key={v.id} v={v} />)}</ul>}
          {agreed && (
            <div className="mt-5 rounded-2xl border border-line p-5">
              <EditForm action={addVisit.bind(null, entry.id)} submit={days.length ? "Add another day" : "Add this day"} clearOnSave fields={[
                { kind: "date", name: "day", label: "Day", value: "" },
                { kind: "time", name: "time", label: "Time", hint: "Leave empty if it is not settled yet.", value: "" },
                { kind: "date", name: "endDay", label: "Last day", hint: "Only when it lasts more than one day.", value: "" },
              ]} />
            </div>
          )}
        </section>
      )}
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
