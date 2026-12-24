import { after, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { entries, intakes } from "@/db/schema";
import { getIntakeFields, getSite, getVisibleServices } from "@/lib/data";
import { buildOwnerEmail, sendOwnerEmail } from "@/lib/email";
import { HONEYPOT_NAME } from "@/lib/honeypot";
import { MESSAGES, validateAnswers } from "@/lib/intake";
import { clientIp } from "@/lib/ip";
import { logProblem } from "@/lib/problems";
import { recentCount, record } from "@/lib/rate-limit";
import { cleanSource } from "@/lib/source";
import { TIME_ZONE } from "@/lib/time";

export const dynamic = "force-dynamic";

const FORM_LIMIT = 5;

const body = z.object({
  intakeId: z.string().min(1).max(60),
  submissionKey: z.string().uuid(),
  answers: z.record(z.string(), z.string().max(10000)),
  source: z.string().max(500).optional(),
  [HONEYPOT_NAME]: z.string().max(10000).optional(),
});

function todayHere(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

export async function POST(req: Request) {
  let parsed: z.infer<typeof body>;
  try {
    const json = await req.json();
    const res = body.safeParse(json);
    if (!res.success) return NextResponse.json({ ok: false, formError: MESSAGES.checkAnswers }, { status: 400 });
    parsed = res.data;
  } catch {
    return NextResponse.json({ ok: false, formError: MESSAGES.checkAnswers }, { status: 400 });
  }

  // A filled honeypot is a bot: answer like a success, store nothing.
  if (parsed[HONEYPOT_NAME]) return NextResponse.json({ ok: true });

  try {
    if (process.env.E2E_FAULTS === "1" && req.headers.get("x-e2e-fault") === "db") {
      throw new Error("Simulated database outage (test)");
    }
    const ip = clientIp(req.headers);
    if ((await recentCount("form", ip)) >= FORM_LIMIT) {
      return NextResponse.json({ ok: false, formError: MESSAGES.rateLimited }, { status: 429 });
    }

    const [intake] = await db.select().from(intakes).where(eq(intakes.id, parsed.intakeId));
    if (!intake) return NextResponse.json({ ok: false, formError: MESSAGES.checkAnswers }, { status: 400 });

    const serviceNames = (await getVisibleServices()).map((s) => s.name);
    const fields = await getIntakeFields(intake.id, serviceNames);
    const result = validateAnswers(fields, parsed.answers, todayHere());
    if (!result.ok) {
      return NextResponse.json({ ok: false, fieldErrors: result.fieldErrors, formError: result.formError }, { status: 422 });
    }
    if (!result.email) return NextResponse.json({ ok: false, formError: MESSAGES.checkAnswers }, { status: 422 });

    const inserted = await db
      .insert(entries)
      .values({
        intakeId: intake.id,
        answers: result.answers,
        email: result.email,
        phone: result.phone,
        step: intake.steps[0] ?? "New",
        source: cleanSource(parsed.source),
        submissionKey: parsed.submissionKey,
      })
      .onConflictDoNothing({ target: entries.submissionKey })
      .returning({ id: entries.id, createdAt: entries.createdAt });

    const row = inserted[0];
    if (row) {
      await record("form", ip);
      const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || new URL(req.url).origin;
      after(async () => {
        if (!process.env.RESEND_API_KEY) return;
        const s = await getSite();
        const to = s?.notifyEmail || process.env.ADMIN_EMAIL;
        if (!to) return;
        const email = buildOwnerEmail({
          siteName: s?.name ?? "your site",
          calledOne: intake.calledOne,
          answers: result.answers,
          createdAt: row.createdAt,
          link: `${origin}/admin/entries/${row.id}`,
        });
        const sent = await sendOwnerEmail(to, email);
        if (typeof sent === "string") await logProblem("email", `The email about a new ${intake.calledOne} was not sent. ${sent}`);
      });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    await logProblem(
      "form",
      `A visitor could not send the form: ${e instanceof Error ? e.message : String(e)}. They were asked to try again.`,
    );
    return NextResponse.json({ ok: false, formError: MESSAGES.general }, { status: 500 });
  }
}
