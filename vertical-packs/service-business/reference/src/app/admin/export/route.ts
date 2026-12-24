import { and, asc, eq, gt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { entries, formFields, intakes } from "@/db/schema";
import { CSV_BOM, csvRow } from "@/lib/csv";
import { isOwner } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Everything as a CSV, streamed in batches. Questions that were removed since keep their column. */
export async function GET(req: Request) {
  if (!(await isOwner())) return new Response("Please sign in first.", { status: 401 });
  const id = new URL(req.url).searchParams.get("in") ?? "";
  const [intake] = await db.select().from(intakes).where(eq(intakes.id, id));
  if (!intake) return new Response("Not found", { status: 404 });
  const now = await db.select({ key: formFields.key, label: formFields.label }).from(formFields).where(eq(formFields.intakeId, id)).orderBy(asc(formFields.position));
  const past = (await db.execute(sql`select distinct on (a->>'key') a->>'key' as key, a->>'label' as label from entries, jsonb_array_elements(answers) a where intake_id = ${id}`)).rows as { key: string; label: string }[];
  const cols = [...now, ...past.filter((p) => !now.some((n) => n.key === p.key))];
  const enc = new TextEncoder();
  let last: { at: Date; id: string } | null = null;
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(enc.encode(CSV_BOM + csvRow(["Sent", "Step", ...cols.map((x) => x.label), "Source", "Note", "Sample"])));
    },
    async pull(c) {
      // Postgres keeps microseconds and a Date does not, so the cursor compares at milliseconds.
      const at = sql`date_trunc('milliseconds', ${entries.createdAt})`;
      const rows: (typeof entries.$inferSelect)[] = await db.select().from(entries)
        .where(and(eq(entries.intakeId, id), last ? or(sql`${at} > ${last.at.toISOString()}::timestamptz`, and(sql`${at} = ${last.at.toISOString()}::timestamptz`, gt(entries.id, last.id))) : undefined))
        .orderBy(at, asc(entries.id)).limit(500);
      if (rows.length) c.enqueue(enc.encode(rows.map((r) => csvRow([r.createdAt.toISOString(), r.step, ...cols.map((x) => r.answers.find((a) => a.key === x.key)?.value ?? ""), r.source, r.note ?? "", r.isSample ? "Sample" : ""])).join("")));
      const end = rows.at(-1);
      if (!end || rows.length < 500) return c.close();
      last = { at: end.createdAt, id: end.id };
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${id.replace(/[^a-z0-9-]/gi, "")}.csv"`, "Cache-Control": "no-store" } });
}
