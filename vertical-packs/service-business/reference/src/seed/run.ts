import { eq } from "drizzle-orm";
import type { DB } from "@/db";
import { today, weekdayFrom } from "@/lib/days";
import { blocks, entries, entryEvents, formFields, intakes, services, site, todos, visits } from "@/db/schema";
import { BLOCKS, INTAKES, SAMPLE_ENTRIES, SERVICES, SITE, TODOS } from "./brief-data";

/** Inserts the brief's content. Safe on an empty database; a second run changes nothing. */
export async function seed(db: DB): Promise<{ created: boolean }> {
  return db.transaction(async (tx) => {
    const existing = await tx.select({ id: site.id }).from(site).where(eq(site.id, 1));
    const fresh = existing.length === 0;

    await tx
      .insert(site)
      .values({ id: 1, ...SITE })
      .onConflictDoNothing();

    await tx
      .insert(blocks)
      .values(BLOCKS.map((b, i) => ({ id: b.id, type: b.type, position: i, visible: true, content: b.content })))
      .onConflictDoNothing();

    if (SERVICES.length) await tx
      .insert(services)
      .values(SERVICES.map((s, i) => ({ ...s, position: i, visible: true })))
      .onConflictDoNothing();

    for (const [i, intake] of INTAKES.entries()) {
      const { fields, ...rest } = intake;
      await tx
        .insert(intakes)
        .values({ ...rest, position: i })
        .onConflictDoNothing();
      await tx
        .insert(formFields)
        .values(
          fields.map((f, j) => ({
            intakeId: intake.id,
            key: f.key,
            label: f.label,
            type: f.type,
            required: f.required,
            options: f.options ?? null,
            optionsFrom: f.optionsFrom ?? null,
            position: j,
          })),
        )
        .onConflictDoNothing();
    }

    if (TODOS.length) await tx
      .insert(todos)
      .values(TODOS.map((t, i) => ({ ...t, position: i })))
      .onConflictDoNothing();

    // Samples only on the very first seed, so removing them stays removed.
    if (fresh) {
      const intake = INTAKES[0];
      for (const s of SAMPLE_ENTRIES) {
        const answers = intake.fields.map((f, i) => ({ key: f.key, label: f.label, value: s.a[i] ?? "" }));
        const createdAt = new Date(Date.now() - s.daysAgo * 24 * 60 * 60 * 1000 - 60 * 60 * 1000);
        const inserted = await tx
          .insert(entries)
          .values({
            intakeId: intake.id,
            answers,
            email: answers.find((a) => a.key === "email")?.value ?? "",
            phone: answers.find((a) => a.key === "phone")?.value || null,
            step: s.step,
            seenAt: s.seen ? createdAt : null,
            source: s.source,
            isSample: true,
            submissionKey: s.key,
            createdAt,
          })
          .onConflictDoNothing()
          .returning({ id: entries.id });
        if (inserted[0] && s.step !== intake.steps[0]) {
          await tx.insert(entryEvents).values({
            entryId: inserted[0].id,
            fromStep: intake.steps[0],
            toStep: s.step,
            createdAt: new Date(createdAt.getTime() + 2 * 60 * 60 * 1000),
          });
          // One day on the list for the sample that was accepted, so Coming up shows how it looks.
          if ("visitInDays" in s) await tx.insert(visits).values({ entryId: inserted[0].id, day: weekdayFrom(today(), s.visitInDays as number), time: "10:00" });
        }
      }
    }
    return { created: fresh };
  });
}
