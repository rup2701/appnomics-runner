import "server-only";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { business, customers, entries, formFields, visits, type Answer } from "@/db/schema";
import { BUSINESS } from "@/seed/business-data";
import { getIntakes, headline } from "./admin";
import { today } from "./days";

export const CUSTOMERS_PAGE = 50;

const TURNED_DOWN = /declin|reject|cancel|turn(ed)? down|not a fit|no thanks|said no/i;
/** Still talking: the owner has done something, and nothing is agreed. */
const STILL_OPEN = /quot|contact|repli|talk|call|waiting|review|maybe|pending/i;

/** The owner said yes: past the first step, and not turned down. Steps are the owner's own words, so this reads them. */
export const isAgreed = (steps: string[], step: string) => steps.indexOf(step) > 0 && !TURNED_DOWN.test(step) && !STILL_OPEN.test(step);
/** Agreed and still to be done. The last of several agreed steps ("Done") needs nothing more. */
export function needsDay(steps: string[], step: string): boolean {
  const agreed = steps.filter((s) => isAgreed(steps, s));
  return agreed.includes(step) && (agreed.length === 1 || step !== agreed.at(-1));
}

/** People on a waitlist are not waiting for an answer, and get no day. */
export const isList = (intake: { kind: string }) => intake.kind === "waitlist";

type Entry = typeof entries.$inferSelect;
export type VisitRow = { id: string; day: string; endDay: string | null; time: string | null; entry: Entry; title: string; service: string; customer: string | null };

async function serviceKeys(): Promise<Set<string>> {
  const rows = await db.select({ key: formFields.key }).from(formFields).where(eq(formFields.optionsFrom, "services"));
  return new Set(rows.map((r) => r.key));
}
const serviceOf = (answers: Answer[], keys: Set<string>) => answers.find((a) => keys.has(a.key))?.value ?? "";

/** Agreed days from today on, soonest first. A stay that has started is still in it. */
export async function comingUp(limit = 200): Promise<VisitRow[]> {
  const [intakes, keys, rows] = await Promise.all([
    getIntakes(), serviceKeys(),
    db.select({ v: visits, e: entries, name: customers.name }).from(visits)
      .innerJoin(entries, eq(entries.id, visits.entryId))
      .leftJoin(customers, eq(customers.email, entries.email))
      .where(gte(sql`coalesce(${visits.endDay}, ${visits.day})`, today()))
      .orderBy(asc(visits.day), sql`${visits.time} asc nulls last`, asc(visits.createdAt)).limit(1000),
  ]);
  return rows
    .filter(({ e }) => {
      const i = intakes.find((i) => i.id === e.intakeId);
      return i && !isList(i) && isAgreed(i.steps, e.step);
    })
    .slice(0, limit)
    .map(({ v, e, name }) => {
      const h = headline(e.answers);
      const own = h.whose !== "other";
      return { id: v.id, day: v.day, endDay: v.endDay, time: v.time, entry: e, title: own && name ? name : h.title, service: serviceOf(e.answers, keys), customer: own ? null : name };
    });
}

export async function visitsFor(entryId: string) {
  return db.select().from(visits).where(eq(visits.entryId, entryId)).orderBy(asc(visits.day), sql`${visits.time} asc nulls last`);
}

/** What waits for the owner: new ones first come first served, then the agreed ones that have no day yet. */
export async function waiting() {
  const intakes = await getIntakes();
  const fresh: Entry[] = [], noDay: Entry[] = [];
  for (const i of intakes.filter((i) => !isList(i))) {
    fresh.push(...(await db.select().from(entries).where(and(eq(entries.intakeId, i.id), eq(entries.step, i.steps[0]))).orderBy(asc(entries.createdAt)).limit(100)));
    const steps = i.steps.filter((s) => needsDay(i.steps, s));
    if (steps.length) {
      noDay.push(...(await db.select().from(entries)
        .where(and(eq(entries.intakeId, i.id), inArray(entries.step, steps), sql`not exists (select 1 from ${visits} where ${visits.entryId} = ${entries.id})`))
        .orderBy(asc(entries.createdAt)).limit(100)));
    }
  }
  return { fresh, noDay };
}

export type CustomerRow = { id: string; email: string; name: string; about: string; count: number; last: Date; isSample: boolean };

/**
 * What to call a customer. `name` is what the owner saved, or the name they gave in the form, latest first.
 * `about` is who it is for when the form asks that instead, a child or a pet: "Mia" or "Mia and Leo".
 */
function called(list: Entry[], saved: string | null | undefined): { name: string; about: string } {
  const heads = list.map((e) => headline(e.answers));
  const others = [...new Map(heads.filter((h) => h.whose === "other").map((h) => [h.title.toLowerCase(), h.title])).values()];
  return {
    name: saved || heads.find((h) => h.whose === "customer")?.title || "",
    about: others.length < 2 ? (others[0] ?? "") : `${others.slice(0, -1).join(", ")} and ${others.at(-1)}`,
  };
}

/** Everyone who sent something, one row for each email, the latest first. */
export async function listCustomers(q: string, page: number): Promise<{ rows: CustomerRow[]; more: boolean }> {
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const groups = await db.select({ email: entries.email, name: customers.name, n: sql<number>`count(*)::int`, last: sql<string>`max(${entries.createdAt})` })
    .from(entries).leftJoin(customers, eq(customers.email, entries.email))
    .where(q ? sql`(${entries.email} ilike ${like} or ${customers.name} ilike ${like} or exists (select 1 from entries x, jsonb_array_elements(x.answers) a where x.email = ${entries.email} and a->>'value' ilike ${like}))` : undefined)
    .groupBy(entries.email, customers.name).orderBy(desc(sql`max(${entries.createdAt})`), asc(entries.email))
    .limit(CUSTOMERS_PAGE + 1).offset((page - 1) * CUSTOMERS_PAGE);
  const shown = groups.slice(0, CUSTOMERS_PAGE);
  if (!shown.length) return { rows: [], more: false };
  const all = await db.select().from(entries).where(inArray(entries.email, shown.map((g) => g.email))).orderBy(desc(entries.createdAt));
  return {
    more: groups.length > CUSTOMERS_PAGE,
    rows: shown.map((g) => {
      const theirs = all.filter((e) => e.email === g.email);
      return { id: theirs[0].id, email: g.email, ...called(theirs, g.name), count: g.n, last: new Date(g.last), isSample: theirs.every((e) => e.isSample) };
    }),
  };
}

/** A customer, found by any one of their requests, so that no email address stands in a web address. */
export async function getCustomer(entryId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(entryId)) return null;
  const [one] = await db.select({ email: entries.email }).from(entries).where(eq(entries.id, entryId));
  if (!one) return null;
  const [list, [extra], keys] = await Promise.all([
    db.select().from(entries).where(eq(entries.email, one.email)).orderBy(desc(entries.createdAt)),
    db.select().from(customers).where(eq(customers.email, one.email)),
    serviceKeys(),
  ]);
  if (!list.length) return null;
  const days = await db.select().from(visits).where(inArray(visits.entryId, list.map((e) => e.id)));
  return {
    email: one.email, ...called(list, extra?.name), note: extra?.note ?? "",
    phone: list.find((e) => e.phone)?.phone ?? null,
    isSample: list.every((e) => e.isSample),
    latest: list[0],
    list: list.map((e) => ({ entry: e, service: serviceOf(e.answers, keys), days: days.filter((v) => v.entryId === e.id).sort((a, b) => a.day.localeCompare(b.day)) })),
  };
}

export async function getBusiness(): Promise<{ understood: string[]; care: string[] }> {
  const [row] = await db.select().from(business).where(eq(business.id, 1));
  return row ?? BUSINESS;
}
