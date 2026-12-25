import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { SampleTag, VisitLine } from "@/components/admin/days";
import { ActionButton, ConfirmButton } from "@/components/admin/forms";
import { buttonVariants } from "@/components/ui/button";
import { fmtDate, getIntakes, headline, openTodos, recentProblems, sampleCount, stepCounts } from "@/lib/admin";
import { comingUp, isList, waiting } from "@/lib/business";
import { dayName, fmtDay, today } from "@/lib/days";
import { requireOwner } from "@/lib/session";
import { siteUrl } from "@/lib/utils";
import { clearProblems, dismissTodo } from "../actions";

const more = "inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline underline-offset-4";
const h2 = "font-display text-2xl font-medium";

export default async function Home() {
  await requireOwner();
  const intakes = await getIntakes();
  const [{ fresh, noDay }, soon, todos, problems, samples, counts] = await Promise.all([
    waiting(), comingUp(), openTodos(), recentProblems(), sampleCount(), Promise.all(intakes.map((i) => stepCounts(i.id))),
  ]);
  const main = intakes.filter((i) => !isList(i));
  const one = main[0]?.calledOne ?? "request", many = main.length === 1 ? main[0].calledMany : "messages";
  const word = (e: { intakeId: string }) => intakes.find((i) => i.id === e.intakeId)?.calledOne ?? one;
  const everSent = counts.some((c) => Object.values(c).some((n) => n > 0));
  // Samples show how it works, but are never the next thing to do.
  const ask = fresh.find((e) => !e.isSample), dayless = noDay.find((e) => !e.isSample);
  const next = ask
    ? { title: `Answer the ${word(ask)} ${headline(ask.answers).whose === "customer" ? "from" : "for"} ${headline(ask.answers).title}`, text: `It came in ${fmtDate(ask.createdAt)}. They are waiting to hear from you.`, href: `/admin/entries/${ask.id}`, label: `Open the ${word(ask)}` }
    : dayless
      ? { title: `Pick a day for ${headline(dayless.answers).title}`, text: `You said yes, and it has no day yet. Add one and it goes on your list.`, href: `/admin/entries/${dayless.id}#when`, label: "Add the day" }
      : todos[0]
        ? { title: "Finish your site", text: todos[0].label, href: todos[0].href, label: "Do this now" }
        : !everSent || !main.length
          ? { title: "Share your site", text: "Send it to three people who know someone who could use you.", href: siteUrl(), label: "Open my site" }
          : { title: "You are all caught up", text: `Nobody is waiting for an answer. New ${many} appear here.`, href: "/admin/customers", label: "See my customers" };
  const now = today();
  return (
    <>
      <p className="text-muted">{fmtDay(now)}</p>
      <h1 className="font-display text-4xl font-semibold">Home</h1>

      <section data-next className="mt-6 rounded-3xl bg-tint-strong p-6" aria-labelledby="next">
        <p className="font-semibold text-primary">Your next step</p>
        <h2 id="next" className="mt-1 break-words font-display text-2xl font-semibold">{next.title}</h2>
        <p className="mt-2 max-w-prose break-words">{next.text}</p>
        <Link href={next.href} className={buttonVariants({ className: "mt-4" })}>{next.label}<ArrowRight aria-hidden="true" /></Link>
      </section>

      {main.length > 0 && <div className="mt-10 grid gap-10 md:grid-cols-2">
        <section data-waiting aria-labelledby="waiting">
          <h2 id="waiting" className={h2}>Waiting for you</h2>
          {fresh.length + noDay.length === 0 ? <p className="mt-3 text-muted">Nothing right now. New {many} appear here first.</p> : (
            <ul className="mt-4 space-y-3">
              {[...fresh.map((e) => ({ e, why: "Needs your answer" })), ...noDay.map((e) => ({ e, why: "Needs a day" }))].sort((a, b) => Number(a.e.isSample) - Number(b.e.isSample)).slice(0, 4).map(({ e, why }) => (
                <li key={e.id}>
                  <Link href={`/admin/entries/${e.id}`} className="block rounded-2xl border-2 border-line bg-surface p-4 hover:border-primary">
                    <span className="flex flex-wrap items-center gap-2"><span className="break-words text-lg font-semibold">{headline(e.answers).title}</span>{e.isSample && <SampleTag />}</span>
                    <span className="block text-muted">{why} · {fmtDate(e.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 flex flex-wrap gap-x-6">{intakes.map((i) => <Link key={i.id} href={`/admin/requests?in=${i.id}`} className={more}>All {i.calledMany}</Link>)}</p>
        </section>

        <section data-soon aria-labelledby="soon">
          <h2 id="soon" className={h2}>Coming up</h2>
          {soon.length === 0 ? <p className="mt-3 text-muted">No days yet. When you say yes to a {one}, add its day and it shows here.</p> : (
            <ul className="mt-4 space-y-3">
              {soon.slice(0, 3).map((v) => <li key={v.id}><p className="mb-1 font-semibold">{dayName(v.day < now ? now : v.day, now)}</p><VisitLine v={v} /></li>)}
            </ul>
          )}
          <Link href="/admin/coming-up" className={`${more} mt-2`}>{soon.length > 3 ? `All ${soon.length} coming up` : "See the whole list"}</Link>
        </section>
      </div>}

      {todos.length > 0 && (
        <section className="mt-12" aria-labelledby="todo">
          <h2 id="todo" className={h2}>Still to add</h2>
          <ul className="mt-3">
            {todos.map((t) => (
              <li key={t.id} data-todo={t.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
                <Link href={t.href} className="flex min-h-11 max-w-prose flex-1 basis-60 items-center font-semibold text-primary underline underline-offset-4">{t.label}</Link>
                <ActionButton action={dismissTodo.bind(null, t.id)} label={`Done or not needed: ${t.label}`}>Done or not needed</ActionButton>
              </li>
            ))}
          </ul>
        </section>
      )}
      {problems.length > 0 && (
        <section className="mt-12" aria-labelledby="problems">
          <h2 id="problems" className={h2}>Recent problems</h2>
          <ul className="mt-3 space-y-3">{problems.map((p) => <li key={p.id} data-problem className="break-words border-t border-line pt-3"><span className="text-muted">{fmtDate(p.createdAt)}</span><br />{p.message}</li>)}</ul>
          <div className="mt-4"><ConfirmButton action={clearProblems} label="Clear this list" question="Clear the list of problems?" yes="Clear" /></div>
        </section>
      )}
      {samples > 0 && <p className="mt-10 text-muted">The ones marked Sample are made up, to show you how this works. You can remove them at the end of <Link href="/admin/requests" className="font-semibold text-primary underline">your {main[0]?.calledMany ?? "list"}</Link>.</p>}
    </>
  );
}
