import Link from "next/link";
import { removeVisit } from "@/app/admin/actions";
import type { VisitRow } from "@/lib/business";
import { fmtDay, fmtTime } from "@/lib/days";
import { ConfirmButton } from "./forms";

export function SampleTag() {
  return <span className="rounded-full bg-tint-strong px-3 py-0.5 text-sm font-semibold">Sample</span>;
}

export const spanOf = (v: { day: string; endDay: string | null; time: string | null }) =>
  `${fmtDay(v.day)}${v.endDay ? ` to ${fmtDay(v.endDay)}` : ""}${v.time ? `, ${fmtTime(v.time)}` : ""}`;

/** A day on a request's own page, with a way to take it off. */
export function DayItem({ v }: { v: { id: string; day: string; endDay: string | null; time: string | null } }) {
  return (
    <li data-day className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
      <span className="font-semibold">{spanOf(v)}</span>
      <ConfirmButton action={removeVisit.bind(null, v.id)} label="Remove" question={`Take ${spanOf(v)} off your list?`} yes="Remove" />
    </li>
  );
}

/** One line in Coming up: when, who, and what. It opens the request. */
export function VisitLine({ v }: { v: VisitRow }) {
  return (
    <Link data-visit href={`/admin/entries/${v.entry.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border-2 border-line bg-surface p-4 hover:border-primary">
      <span className="w-24 shrink-0 font-semibold text-primary">{v.time ? fmtTime(v.time) : v.endDay ? "All day" : "Time not set"}</span>
      <span className="min-w-0 flex-1 basis-48">
        <span className="flex flex-wrap items-center gap-x-2"><span className="break-words text-lg font-semibold">{v.title}{v.customer && <span className="font-normal text-muted"> with {v.customer}</span>}</span>{v.entry.isSample && <SampleTag />}</span>
        <span className="block break-words text-muted">{[v.service, v.endDay && `until ${fmtDay(v.endDay)}`].filter(Boolean).join(" · ")}</span>
      </span>
    </Link>
  );
}
