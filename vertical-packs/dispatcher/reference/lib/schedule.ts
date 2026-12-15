// Who can do a job, when, and what a delay does to the rest of the day. Plain code, no model.
// Times are instants (Date). Turn the shop's opening hours into shifts once, in the shop's own time zone, before calling this.

export type Span = { start: Date; end: Date };
export type Tech = { id: string; name: string; active: boolean; skills: string[]; licenses: string[]; zips: string[]; shifts: Span[] };
/** start and end are the planned work. arriveFrom and arriveBy are the window promised to the customer. */
export type Booking = Span & { id: string; techId: string; arriveFrom: Date; arriveBy: Date };
export type Need = { skill: string; zip: string; license?: string };
export type Slot = Span & { techId: string };

const MIN = 60_000;
const add = (d: Date, minutes: number) => new Date(d.getTime() + minutes * MIN);

export const eligibleTechs = (techs: Tech[], need: Need): Tech[] =>
  techs.filter((t) => t.active && t.skills.includes(need.skill) && t.zips.includes(need.zip) && (!need.license || t.licenses.includes(need.license)));

/** Open starts for one tech, every stepMin, leaving bufferMin of travel on both sides of a booking. */
export function openSlots(tech: Tech, bookings: Booking[], opts: { minutes: number; bufferMin: number; stepMin?: number; notBefore: Date }): Slot[] {
  const { minutes, bufferMin, stepMin = 30, notBefore } = opts;
  if (!(minutes > 0) || !(stepMin > 0) || bufferMin < 0) throw new Error("minutes and stepMin must be above zero, bufferMin zero or more");
  const taken = bookings.filter((b) => b.techId === tech.id);
  const out: Slot[] = [];
  for (const shift of tech.shifts) {
    for (let start = shift.start; add(start, minutes) <= shift.end; start = add(start, stepMin)) {
      const end = add(start, minutes);
      if (start < notBefore) continue;
      if (taken.some((b) => start < add(b.end, bufferMin) && add(end, bufferMin) > b.start)) continue;
      out.push({ techId: tech.id, start, end });
    }
  }
  return out;
}

/** The choices to offer: the earliest times that differ from each other. Empty means a person has to call the customer. */
export function proposeSlots(techs: Tech[], bookings: Booking[], need: Need, opts: { minutes: number; bufferMin: number; stepMin?: number; notBefore: Date; count?: number; apartMin?: number }): Slot[] {
  const { count = 2, apartMin = 120 } = opts;
  const all = eligibleTechs(techs, need)
    .flatMap((t) => openSlots(t, bookings, opts))
    .sort((a, b) => a.start.getTime() - b.start.getTime() || a.techId.localeCompare(b.techId));
  const out: Slot[] = [];
  for (const s of all) {
    if (out.length === count) break;
    if (out.every((o) => Math.abs(s.start.getTime() - o.start.getTime()) >= apartMin * MIN)) out.push(s);
  }
  return out;
}

export type Affected = { bookingId: string; start: Date; end: Date; lateBy: number; keepsWindow: boolean };

/**
 * A tech runs late on one job: which of their later bookings move, and does each still meet the window promised?
 * This only reports. Nothing is saved here: a broken window needs the customer or the dispatcher to say yes.
 */
export function delayImpact(bookings: Booking[], lateId: string, delayMin: number, bufferMin: number): Affected[] {
  const late = bookings.find((b) => b.id === lateId);
  if (!late) throw new Error("No such booking");
  if (!(delayMin > 0)) return [];
  const later = bookings.filter((b) => b.techId === late.techId && b.id !== late.id && b.start >= late.end).sort((a, b) => a.start.getTime() - b.start.getTime());
  const out: Affected[] = [];
  let free = add(late.end, delayMin);
  for (const b of later) {
    const start = add(free, bufferMin);
    if (start <= b.start) break; // a gap took up the delay
    const end = new Date(start.getTime() + (b.end.getTime() - b.start.getTime()));
    out.push({ bookingId: b.id, start, end, lateBy: Math.round((start.getTime() - b.start.getTime()) / MIN), keepsWindow: start <= b.arriveBy });
    free = end;
  }
  return out;
}
