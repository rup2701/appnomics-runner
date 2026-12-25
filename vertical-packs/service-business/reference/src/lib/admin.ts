import "server-only";
import { and, asc, count, desc, eq, gt, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { blocks, entries, entryEvents, images, intakes, problems, services, site, todos } from "@/db/schema";
import { TIME_ZONE } from "./time";

export const PAGE_SIZE = 50;

export async function getIntakes() {
  return db.select().from(intakes).orderBy(asc(intakes.position), asc(intakes.id));
}

/** New means it is still in the first step. Samples never count. */
export async function stepCounts(intakeId: string): Promise<Record<string, number>> {
  const rows = await db.select({ step: entries.step, n: count() }).from(entries).where(and(eq(entries.intakeId, intakeId), eq(entries.isSample, false))).groupBy(entries.step);
  return Object.fromEntries(rows.map((r) => [r.step, Number(r.n)]));
}

export async function sampleCount(): Promise<number> {
  const [r] = await db.select({ n: count() }).from(entries).where(eq(entries.isSample, true));
  return Number(r?.n ?? 0);
}

export async function listEntries(o: { intakeId: string; step?: string; q?: string; page: number }) {
  const where: (SQL | undefined)[] = [eq(entries.intakeId, o.intakeId)];
  if (o.step) where.push(eq(entries.step, o.step));
  if (o.q) {
    const like = `%${o.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push(or(sql`${entries.email} ilike ${like}`, sql`exists (select 1 from jsonb_array_elements(${entries.answers}) a where a->>'value' ilike ${like})`));
  }
  const rows = await db.select().from(entries).where(and(...where)).orderBy(desc(entries.createdAt)).limit(PAGE_SIZE + 1).offset((o.page - 1) * PAGE_SIZE);
  return { rows: rows.slice(0, PAGE_SIZE), more: rows.length > PAGE_SIZE };
}

export async function getEntry(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [entry] = await db.select().from(entries).where(eq(entries.id, id));
  if (!entry) return null;
  const [intake] = await db.select().from(intakes).where(eq(intakes.id, entry.intakeId));
  if (!intake) return null;
  const events = await db.select().from(entryEvents).where(eq(entryEvents.entryId, id)).orderBy(asc(entryEvents.id));
  const [others] = await db.select({ n: count() }).from(entries).where(and(eq(entries.email, entry.email), eq(entries.isSample, false)));
  return { entry, intake, events, others: entry.isSample ? 0 : Math.max(0, Number(others?.n ?? 0) - 1) };
}

export async function recentProblems() {
  return db.select().from(problems).where(gt(problems.createdAt, new Date(Date.now() - 14 * 86_400_000))).orderBy(desc(problems.id)).limit(5);
}

/** What is still to add, from the brief. An item with a check goes away by itself once it is done. */
export async function openTodos() {
  const list = await db.select().from(todos).where(eq(todos.dismissed, false)).orderBy(asc(todos.position));
  if (!list.length) return [];
  const [s] = await db.select().from(site).where(eq(site.id, 1));
  const [unpriced] = await db.select({ n: count() }).from(services).where(and(eq(services.visible, true), or(isNull(services.price), eq(services.price, ""))));
  const [photos] = await db.select({ n: count() }).from(images);
  const done: Record<string, boolean> = { prices: Number(unpriced?.n) === 0, photos: Number(photos?.n) > 0, phone: Boolean(s?.phone) };
  return list.filter((t) => !(t.check && done[t.check]));
}

export async function getBlocks() {
  return db.select().from(blocks).orderBy(asc(blocks.position));
}

export const fmtDate = (d: Date) => d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE });

/** The customer's own name, and not the name of who or what it is for, a child, a pet or a company. */
const OWN_NAME = /^(full_?|first_?|your_?|customer_?|contact_?)?name$/i;

/** The first answers that matter, without the ones that say how to reach the customer. */
export function headline(answers: { key: string; value: string }[]): { title: string; line: string; whose: "customer" | "other" | null } {
  const useful = answers.filter((a) => a.value && !["email", "phone"].includes(a.key));
  const name = useful.find((a) => OWN_NAME.test(a.key)) ?? useful.find((a) => /name/.test(a.key));
  const rest = useful.filter((a) => a !== name).slice(0, 3).map((a) => a.value);
  return { title: name?.value ?? rest.shift() ?? "No answers", line: rest.join(" · "), whose: !name ? null : OWN_NAME.test(name.key) ? "customer" : "other" };
}
