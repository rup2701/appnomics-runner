import Link from "next/link";
import { VisitLine } from "@/components/admin/days";
import { getIntakes } from "@/lib/admin";
import { comingUp, isList, type VisitRow } from "@/lib/business";
import { dayName, fmtDay, today } from "@/lib/days";
import { requireOwner } from "@/lib/session";

export default async function ComingUp() {
  await requireOwner();
  const [list, intakes] = await Promise.all([comingUp(), getIntakes()]);
  const main = intakes.find((i) => !isList(i));
  const now = today(), one = main?.calledOne ?? "request";
  // Something that has started and is still going on is under today.
  const days = new Map<string, VisitRow[]>();
  for (const v of list) {
    const d = v.day < now ? now : v.day;
    days.set(d, [...(days.get(d) ?? []), v]);
  }
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Coming up</h1>
      <p className="mt-2 max-w-prose text-lg text-muted">The days you agreed on. Only you see this list: your site does not show when you are free.</p>
      {days.size === 0 ? (
        <div data-empty className="mt-6 rounded-3xl bg-tint p-6 text-lg">
          <p className="font-semibold">Nothing on your list yet.</p>
          <p className="mt-2 text-muted">Open a {one} you said yes to and add its day. <Link href="/admin/requests" className="font-semibold text-primary underline">See your {main?.calledMany ?? "requests"}</Link></p>
        </div>
      ) : [...days].sort(([a], [b]) => a.localeCompare(b)).map(([d, rows]) => (
        <section key={d} data-on={d} className="mt-8" aria-label={fmtDay(d, now)}>
          <h2 className="font-display text-2xl font-medium">{dayName(d, now)}{dayName(d, now) !== fmtDay(d, now) && <span className="ml-2 font-sans text-base text-muted">{fmtDay(d, now)}</span>}</h2>
          <ul className="mt-3 space-y-3">{rows.map((v) => <li key={v.id}><VisitLine v={v} /></li>)}</ul>
        </section>
      ))}
    </>
  );
}
