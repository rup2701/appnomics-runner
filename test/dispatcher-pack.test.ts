// The dispatcher pack: danger is never downgraded, nobody is booked twice, a promise is never broken without a yes, and the specs match the code.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { checkReading, decideUrgency, hazardsIn, type Reading } from "../vertical-packs/dispatcher/reference/lib/triage.js";
import { delayImpact, eligibleTechs, openSlots, proposeSlots, type Booking, type Tech } from "../vertical-packs/dispatcher/reference/lib/schedule.js";
import { canMove, needsApproval } from "../vertical-packs/dispatcher/reference/lib/jobs.js";
import { blockedBecause, isOptOut, messageKey, reviewRequestAt } from "../vertical-packs/dispatcher/reference/lib/messages.js";

const pack = path.resolve(import.meta.dirname, "..", "vertical-packs", "dispatcher");
const read = (...p: string[]) => readFile(path.join(pack, ...p), "utf8");
const json = async (...p: string[]) => JSON.parse(await read(...p));
const pass = (name: string) => console.log(`PASS ${name}`);
const at = (time: string) => new Date(`2026-03-02T${time}:00Z`);

{
  const { cases } = await json("samples", "intake-cases.json") as { cases: { id: string; text: string; must_be: string; caught_by_code: boolean }[] };
  assert.equal(cases.length, 20);
  for (const c of cases) {
    assert.equal(hazardsIn(c.text).length > 0, c.caught_by_code, `${c.id}: ${c.text}`);
    if (c.caught_by_code) assert.equal(c.must_be, "emergency", c.id);
  }
  const calm: Reading = { urgency: "routine", confident: true, skill: "plumbing", zip: null, equipment: null, summary: "A drip" };
  assert.equal(decideUrgency("I smell gas", calm).urgency, "emergency", "the model cannot lower danger");
  assert.equal(decideUrgency("a drip", { ...calm, urgency: "emergency" }).urgency, "emergency", "the model can raise it");
  assert.equal(decideUrgency("a drip", null).urgency, "needs_person", "no reading goes to a person");
  assert.equal(decideUrgency("a drip", { ...calm, confident: false }).urgency, "needs_person");
  assert.equal(decideUrgency("a drip", calm).urgency, "routine");
  assert.ok(hazardsIn("can’t shut the water off").includes("flooding"), "curly quotes");
  pass("danger words win over the model, and an unread message goes to a person");
}

{
  const skills = ["plumbing"];
  const good = { urgency: "soon", confident: true, skill: "plumbing", zip: "73301", summary: "Leak" };
  assert.equal(checkReading(good, "leak at 73301", skills)?.zip, "73301");
  assert.equal(checkReading(good, "leak", skills)?.zip, null, "a zip the customer did not write is dropped");
  assert.deepEqual([checkReading({ ...good, skill: "roofing" }, "x", skills)?.skill, checkReading({ ...good, skill: "roofing" }, "x", skills)?.confident], [null, false]);
  assert.equal(checkReading({ ...good, equipment: "Water heater" }, "my water heater leaks", skills)?.equipment, "Water heater");
  assert.equal(checkReading({ ...good, equipment: "Rheem XE50" }, "my water heater leaks", skills)?.equipment, null, "a model the customer did not name is dropped");
  for (const bad of [null, "text", {}, { ...good, urgency: "low" }, { ...good, summary: "" }]) assert.equal(checkReading(bad, "x", skills), null);
  pass("a made-up zip, skill or equipment is dropped and a broken answer is not used");
}

const tech = (id: string, over: Partial<Tech> = {}): Tech => ({ id, name: id, active: true, skills: ["plumbing"], licenses: [], zips: ["73301"], shifts: [{ start: at("08:00"), end: at("16:00") }], ...over });
const booking = (id: string, start: string, end: string, by: string, techId = "a"): Booking => ({ id, techId, start: at(start), end: at(end), arriveFrom: at(start), arriveBy: at(by) });

{
  const need = { skill: "plumbing", zip: "73301" };
  const techs = [tech("a"), tech("off", { active: false }), tech("far", { zips: ["10001"] }), tech("hvac", { skills: ["hvac"] })];
  assert.deepEqual(eligibleTechs(techs, need).map((t) => t.id), ["a"]);
  assert.deepEqual(eligibleTechs(techs, { ...need, license: "master" }), []);
  const opts = { minutes: 60, bufferMin: 30, notBefore: at("08:00") };
  const starts = openSlots(tech("a"), [booking("1", "10:00", "11:00", "11:00")], opts).map((s) => s.start.toISOString().slice(11, 16));
  assert.deepEqual(starts.slice(0, 4), ["08:00", "08:30", "11:30", "12:00"], "travel time on both sides");
  assert.equal(starts.at(-1), "15:00", "the job ends inside the shift");
  const two = proposeSlots(techs, [], need, opts).map((s) => s.start.toISOString().slice(11, 16));
  assert.deepEqual(two, ["08:00", "10:00"], "two choices that differ");
  assert.deepEqual(proposeSlots([], [], need, opts), [], "nobody free means no offer");
  assert.throws(() => openSlots(tech("a"), [], { ...opts, stepMin: 0 }));
  pass("only a tech with the skill, area and license is offered, with travel time left");
}

{
  const day = [booking("1", "09:00", "10:00", "10:00"), booking("2", "10:30", "11:30", "12:00"), booking("3", "12:00", "13:00", "12:30"), booking("4", "15:00", "16:00", "16:00"), booking("x", "10:30", "11:30", "11:00", "b")];
  assert.deepEqual(delayImpact(day, "1", 45, 30).map((a) => [a.bookingId, a.lateBy, a.keepsWindow]), [["2", 45, true], ["3", 45, false]]);
  assert.deepEqual(delayImpact(day, "3", 45, 30), [], "a gap takes up the delay");
  assert.deepEqual(delayImpact(day, "1", 0, 30), []);
  pass("a delay moves only the same tech's later jobs, stops at a gap and shows broken windows");
}

{
  assert.ok(canMove("offered", "booked", "customer") && !canMove("offered", "booked", "system"), "only a person books");
  assert.ok(!canMove("booked", "canceled", "system") && !canMove("done", "booked", "dispatcher"));
  const assist = { mode: "assist", estimateLimitCents: 50_000 } as const;
  assert.ok(needsApproval({ kind: "move_booking", keepsWindow: false, customerAgreed: false }, assist));
  assert.equal(needsApproval({ kind: "move_booking", keepsWindow: false, customerAgreed: true }, assist), null);
  assert.ok(needsApproval({ kind: "cancel_booking", customerAsked: false }, assist));
  assert.ok(needsApproval({ kind: "offer_slots", emergency: true }, assist));
  assert.equal(needsApproval({ kind: "send_estimate", cents: 50_000 }, assist), null);
  assert.ok(needsApproval({ kind: "send_estimate", cents: 50_001 }, assist));
  assert.ok(needsApproval({ kind: "send_message" }, { ...assist, mode: "shadow" }), "shadow mode holds everything");
  assert.ok(needsApproval({ kind: "send_invoice" }, assist), "every invoice is checked by a person");
  pass("the system never books or cancels, and a broken promise waits for a yes");
}

{
  const ok = { optedOut: false, marketingConsent: true };
  assert.ok(isOptOut(" STOP. ") && !isOptOut("please stop by at 3"));
  assert.ok(blockedBecause("late", { ...ok, optedOut: true }, 12));
  assert.ok(blockedBecause("review_request", { ...ok, marketingConsent: false }, 12));
  assert.ok(blockedBecause("tune_up", ok, 20) && blockedBecause("tune_up", ok, 8));
  assert.equal(blockedBecause("tune_up", ok, 9), null);
  assert.equal(blockedBecause("late", { ...ok, marketingConsent: false }, 22), null);
  assert.equal(messageKey("j", "late", "45"), "j:late:45");
  assert.equal(reviewRequestAt(at("10:00")).getTime(), at("12:00").getTime());
  pass("opt-outs, consent and hours are checked by code, and every finished job gets the same review request");
}

{
  const db = new PGlite({ extensions: { btree_gist } });
  await db.exec(await read("reference", "db", "schema.sql"));
  const id = async (sql: string, v: unknown[] = []) => (await db.query<{ id: string }>(`${sql} returning id`, v)).rows[0].id;
  const t = await id("insert into techs (name) values ('Sam')");
  const c = await id("insert into customers (phone) values ('+15125550100')");
  const job = () => id("insert into jobs (customer_id, message) values ($1, 'drip')", [c]);
  const book = (j: string, s: string, e: string) => id("insert into bookings (job_id, tech_id, starts_at, ends_at, arrive_from, arrive_by) values ($1,$2,$3,$4,$3,$4)", [j, t, at(s), at(e)]);
  const first = await book(await job(), "10:00", "11:00");
  const second = await job();
  await assert.rejects(book(second, "10:30", "11:30"), /no_double_booking/);
  await book(second, "11:00", "12:00"); // back to back is fine
  await db.query("update bookings set canceled_at = now() where id = $1", [first]);
  await book(await job(), "10:00", "11:00"); // a canceled time is free again
  const say = () => db.query("insert into messages (customer_id, direction, kind, body, dedupe_key) values ($1,'out','late','x','k')", [c]);
  await say();
  await assert.rejects(say(), /unique/);
  await db.close();
  pass("the database refuses a double booking and a repeated message");
}

{
  const brief = await json("brief.example.json");
  assert.equal(brief.site.kind, "dispatcher");
  assert.equal(brief.rules.mode, "shadow", "a new shop starts in shadow mode");
  const skills = new Set(brief.services.map((s: { skill: string }) => s.skill));
  for (const s of skills) assert.ok(brief.techs.some((x: { skills: string[] }) => x.skills.includes(s as string)), `someone can do ${s}`);
  for (const x of brief.techs) for (const z of x.zips) assert.ok(brief.service_area.zips.includes(z), `${z} is in the service area`);
  const epics = (await json("specs", "requirements.json")).epics as { id: string; features: { id: string; acceptance_criteria: string[] }[] }[];
  assert.deepEqual(epics.map((e) => e.id), ["E1", "E2", "E3", "E4", "E5"]);
  const features = epics.flatMap((e) => e.features);
  assert.equal(new Set(features.map((f) => f.id)).size, features.length);
  assert.ok(features.every((f) => f.acceptance_criteria.length));
  const statuses = (await json("specs", "domain-model.json")).job_statuses as string[];
  const sql = await read("reference", "db", "schema.sql");
  assert.deepEqual(/status in \(([^)]+)\)/.exec(sql)![1].replaceAll("'", "").split(","), statuses);
  for (const f of ["stack.json", "experience.json", "edges.json"]) await json("specs", f);
  pass("the example brief, the epics and the statuses agree with the code");
}
