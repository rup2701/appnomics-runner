"use server";

import { and, asc, count, eq, inArray, ne, notInArray } from "drizzle-orm";
import { imageSize } from "image-size";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { blocks, business, customers, entries, entryEvents, formFields, images, intakes, problems, services, site, todos, visits, type LinkItem } from "@/db/schema";
import { BLOCK_SCHEMAS, fieldErrorsFrom, type BlockType } from "@/lib/content";
import { addDays, isDay, isTime, today } from "@/lib/days";
import { FIELD_TYPES } from "@/lib/intake";
import { clientIp } from "@/lib/ip";
import { verifyPassword } from "@/lib/password";
import { logProblem } from "@/lib/problems";
import { clearBucket, recentCount, record } from "@/lib/rate-limit";
import { createSession, destroySession, requireOwner } from "@/lib/session";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, saveImage, storageStatus } from "@/lib/storage";

export type FormState = { ok?: string; warn?: string; error?: string; errors?: Record<string, string>; email?: string };

const str = (f: FormData, k: string, max = 4000) => String(f.get(k) ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
const lines = (f: FormData, k: string) => str(f, k).split("\n").map((l) => l.trim()).filter(Boolean);
const refresh = () => revalidatePath("/", "layout");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const fix = (errors: Record<string, string>): FormState => ({ error: "Not saved yet. Please check the marked fields.", errors });

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  const email = str(f, "email", 254).toLowerCase();
  const ip = clientIp(await headers());
  if ((await recentCount("sign-in", ip)) >= 5) return { error: "Too many attempts. Please try again in ten minutes.", email };
  const known = email === (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  // The password is always checked, so the answer takes as long for an unknown email.
  const right = verifyPassword(String(f.get("password") ?? ""), process.env.ADMIN_PASSWORD_HASH);
  if (!known || !right) {
    await record("sign-in", ip);
    return { error: "That email and password do not match. Please try again.", email };
  }
  await clearBucket("sign-in", ip);
  await createSession();
  redirect("/admin");
}

export async function signOut() {
  await destroySession();
  redirect("/admin/sign-in");
}

// ---- what customers sent ----

export async function moveEntry(id: string, to: string): Promise<{ ok: boolean; from?: string }> {
  await requireOwner();
  return db.transaction(async (tx) => {
    const [e] = await tx.select().from(entries).where(eq(entries.id, id)).for("update");
    if (!e) return { ok: false };
    const [i] = await tx.select({ steps: intakes.steps }).from(intakes).where(eq(intakes.id, e.intakeId));
    if (!i?.steps.includes(to)) return { ok: false };
    if (e.step === to) return { ok: true, from: e.step };
    await tx.update(entries).set({ step: to }).where(eq(entries.id, id));
    await tx.insert(entryEvents).values({ entryId: id, fromStep: e.step, toStep: to });
    return { ok: true, from: e.step };
  }).then((r) => { refresh(); return r; });
}

export async function saveNote(id: string, _: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  await db.update(entries).set({ note: str(f, "note") || null }).where(eq(entries.id, id));
  refresh();
  return { ok: "Note saved." };
}

export async function deleteEntry(id: string) {
  await requireOwner();
  await db.delete(entries).where(eq(entries.id, id));
  await forgetCustomers();
  refresh();
  redirect("/admin/requests");
}

/** What the owner wrote about a customer goes with the last thing that customer sent. */
async function forgetCustomers() {
  await db.delete(customers).where(notInArray(customers.email, db.select({ email: entries.email }).from(entries)));
}

export async function deleteSamples() {
  await requireOwner();
  await db.delete(entries).where(eq(entries.isSample, true));
  await forgetCustomers();
  refresh();
}

export async function dismissTodo(id: string) {
  await requireOwner();
  await db.update(todos).set({ dismissed: true }).where(eq(todos.id, id));
  refresh();
}

export async function clearProblems() {
  await requireOwner();
  await db.delete(problems);
  refresh();
}

// ---- days, customers and the business ----

export async function addVisit(entryId: string, _: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  const day = str(f, "day", 10), endDay = str(f, "endDay", 10), time = str(f, "time", 5);
  const errors: Record<string, string> = {};
  if (!isDay(day)) errors.day = "Please choose a day.";
  else if (day < today()) errors.day = "This day has passed. Please choose today or a later day.";
  else if (day > addDays(today(), 730)) errors.day = "This is more than two years away. Please check the year.";
  if (endDay && !isDay(endDay)) errors.endDay = "Please choose a day, or leave this empty.";
  else if (endDay && !errors.day && endDay < day) errors.endDay = "The last day is before the first one.";
  else if (endDay && !errors.day && endDay > addDays(day, 60)) errors.endDay = "This is more than 60 days long. Please check the dates.";
  if (time && !isTime(time)) errors.time = "Please enter a time, or leave this empty.";
  if (Object.keys(errors).length) return fix(errors);
  const [e] = await db.select({ id: entries.id }).from(entries).where(eq(entries.id, entryId));
  if (!e) return { error: "This one no longer exists." };
  const same = await db.select({ time: visits.time }).from(visits).where(and(eq(visits.entryId, entryId), eq(visits.day, day)));
  if (same.some((v) => (v.time ?? "") === time)) return { error: "That day and time are already on your list." };
  await db.insert(visits).values({ entryId, day, endDay: endDay && endDay !== day ? endDay : null, time: time || null });
  refresh();
  return { ok: "It is on your list under Coming up." };
}

export async function removeVisit(id: string) {
  await requireOwner();
  await db.delete(visits).where(eq(visits.id, id));
  refresh();
}

export async function saveCustomer(entryId: string, _: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  const [e] = await db.select({ email: entries.email }).from(entries).where(eq(entries.id, entryId));
  if (!e) return { error: "This customer no longer exists." };
  const row = { name: str(f, "name", 120) || null, note: str(f, "note") || null, updatedAt: new Date() };
  await db.insert(customers).values({ email: e.email, ...row }).onConflictDoUpdate({ target: customers.email, set: row });
  refresh();
  return { ok: "Saved. Only you can see this." };
}

export async function saveBusiness(_: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  const understood = lines(f, "understood").slice(0, 12), care = lines(f, "care").slice(0, 12);
  if (!understood.length) return fix({ understood: "Please keep at least one line about your business." });
  const row = { understood, care, updatedAt: new Date() };
  await db.insert(business).values({ id: 1, ...row }).onConflictDoUpdate({ target: business.id, set: row });
  refresh();
  return { ok: "Saved. Only you can see this." };
}

// ---- photos ----

/** The photo fields every form shares: a new file with its description, a new description, or remove. */
async function photoFrom(f: FormData, current: string | null): Promise<{ id: string | null } | { errors: Record<string, string> }> {
  if (f.get("removePhoto") === "on") return { id: null };
  const alt = str(f, "photoAlt", 300);
  const file = f.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    if (current && f.has("photoAlt")) {
      if (!alt) return { errors: { photoAlt: "Please describe the photo in a few words, for people who cannot see it." } };
      await db.update(images).set({ alt }).where(eq(images.id, current));
    }
    return { id: current };
  }
  const status = storageStatus();
  if (!status.ok) return { errors: { photo: status.reason } };
  if (!alt) return { errors: { photoAlt: "Please describe the photo in a few words, for people who cannot see it. Then choose the photo again." } };
  if (file.size > MAX_IMAGE_BYTES) return { errors: { photo: "This photo is larger than 8 MB. Please choose a smaller one." } };
  const data = Buffer.from(await file.arrayBuffer());
  let size: { width?: number; height?: number; type?: string; orientation?: number };
  try { size = imageSize(data); } catch { size = {}; }
  // The type comes from the file itself, never from its name.
  const mime = size.type === "jpg" ? "image/jpeg" : `image/${size.type}`;
  if (!size.width || !size.height || !IMAGE_TYPES[mime]) return { errors: { photo: "Please choose a JPEG, PNG or WebP photo." } };
  const turned = (size.orientation ?? 1) >= 5;
  try {
    const url = await saveImage(data, mime);
    const [row] = await db.insert(images).values({ url, alt, width: turned ? size.height : size.width, height: turned ? size.width : size.height }).returning({ id: images.id });
    return { id: row.id };
  } catch (e) {
    await logProblem("photo", `A photo could not be saved: ${e instanceof Error ? e.message : String(e)}`);
    return { errors: { photo: "The photo could not be saved. Please try again." } };
  }
}

// ---- the page ----

export async function saveBlock(id: string, _: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  const [b] = await db.select().from(blocks).where(eq(blocks.id, id));
  if (!b || !(b.type in BLOCK_SCHEMAS)) return { error: "This part of the page no longer exists." };
  const next: Record<string, unknown> = { ...b.content };
  for (const [k, v] of f.entries()) {
    if (typeof v !== "string" || k.startsWith("$") || ["photoAlt", "removePhoto", "visible"].includes(k)) continue;
    next[k] = k === "nextSteps" ? lines(f, k) : str(f, k);
  }
  const parsed = BLOCK_SCHEMAS[b.type as BlockType].safeParse(next);
  if (!parsed.success) return fix(fieldErrorsFrom(parsed.error));
  const content = parsed.data as Record<string, unknown>;
  if ("imageId" in content) {
    const photo = await photoFrom(f, (content.imageId as string | null) ?? null);
    if ("errors" in photo) return fix(photo.errors);
    content.imageId = photo.id;
  }
  const visible = f.get("visible") === "on";
  await db.update(blocks).set({ content, visible }).where(eq(blocks.id, id));
  refresh();
  const left = await db.select({ id: blocks.id }).from(blocks).where(and(eq(blocks.type, "intake"), eq(blocks.visible, true)));
  return { ok: "Saved. It is on your site now.", ...(b.type === "intake" && left.length === 0 ? { warn: "The form is hidden, so customers cannot get in touch through your site." } : {}) };
}

// ---- services ----

export async function saveService(id: string | null, _: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  const name = str(f, "name", 80), text = str(f, "text", 600), price = str(f, "price", 80), limits = lines(f, "limits").slice(0, 8);
  if (!name) return fix({ name: "Please give the service a name." });
  const all = await db.select().from(services).orderBy(asc(services.position));
  if (all.some((s) => s.id !== id && s.name.toLowerCase() === name.toLowerCase())) return fix({ name: "Another service has this name." });
  const old = all.find((s) => s.id === id);
  if (id && !old) return { error: "This service no longer exists." };
  const photo = await photoFrom(f, old?.imageId ?? null);
  if ("errors" in photo) return fix(photo.errors);
  const row = { name, text, limits, price: price || null, imageId: photo.id, visible: f.get("visible") === "on" };
  if (old) await db.update(services).set(row).where(eq(services.id, old.id));
  else {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "service";
    let key = slug;
    for (let n = 2; all.some((s) => s.id === key); n++) key = `${slug}-${n}`;
    await db.insert(services).values({ id: key, ...row, position: (all.at(-1)?.position ?? -1) + 1 });
  }
  refresh();
  const [shown] = await db.select({ n: count() }).from(services).where(eq(services.visible, true));
  return { ok: old ? "Saved. It is on your site now." : "Service added.", ...(Number(shown?.n) === 0 ? { warn: "Every service is hidden, so visitors cannot see what you offer." } : {}) };
}

export async function moveService(id: string, by: -1 | 1) {
  await requireOwner();
  await db.transaction(async (tx) => {
    const all = await tx.select({ id: services.id }).from(services).orderBy(asc(services.position), asc(services.id));
    const i = all.findIndex((s) => s.id === id), j = i + by;
    if (i < 0 || j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    for (const [position, s] of all.entries()) await tx.update(services).set({ position }).where(eq(services.id, s.id));
  });
  refresh();
}

export async function deleteService(id: string) {
  await requireOwner();
  await db.delete(services).where(eq(services.id, id));
  refresh();
}

// ---- the form ----

export async function saveIntake(id: string, _: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  const errors: Record<string, string> = {};
  const row = { submitLabel: str(f, "submitLabel", 40), confirmNote: str(f, "confirmNote", 300), successMessage: str(f, "successMessage", 300), privacyNote: str(f, "privacyNote", 300) };
  if (!row.submitLabel) errors.submitLabel = "Please fill in the button label.";
  if (!row.confirmNote) errors.confirmNote = "Please say what happens before anything is settled.";
  if (!row.successMessage) errors.successMessage = "Please fill in what customers read after sending.";
  if (Object.keys(errors).length) return fix(errors);
  await db.update(intakes).set(row).where(eq(intakes.id, id));
  refresh();
  return { ok: "Saved. It is on your site now." };
}

/** Steps keep their place: each box is one step. Entries in a renamed step move with it. */
export async function saveSteps(id: string, _: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  return db.transaction(async (tx): Promise<FormState> => {
    const [i] = await tx.select().from(intakes).where(eq(intakes.id, id)).for("update");
    if (!i) return { error: "This form no longer exists." };
    const names = i.steps.map((old, n) => ({ old, name: str(f, `step${n}`, 30) }));
    const added = str(f, "newStep", 30);
    const next = [...names.map((x) => x.name), added].filter(Boolean);
    if (new Set(next.map((x) => x.toLowerCase())).size !== next.length) return { error: "Two steps have the same name. Please give each its own." };
    if (next.length < 2 || next.length > 6) return { error: "Please keep between two and six steps." };
    if (!names[0].name) return { error: "The first step is where new ones arrive, so it needs a name." };
    for (const [n, x] of names.entries()) {
      if (x.name) continue;
      const [used] = await tx.select({ n: count() }).from(entries).where(and(eq(entries.intakeId, id), eq(entries.step, x.old)));
      if (Number(used?.n)) return { error: `${used.n} of your ${i.calledMany} are in ${x.old}. Move them first, then remove the step.`, errors: { [`step${n}`]: "Still in use" } };
    }
    // Through a name nobody can type, so two steps can swap names.
    const renamed = names.filter((x) => x.name && x.name !== x.old);
    for (const x of renamed) await tx.update(entries).set({ step: `\u0001${x.old}` }).where(and(eq(entries.intakeId, id), eq(entries.step, x.old)));
    for (const x of renamed) await tx.update(entries).set({ step: x.name }).where(and(eq(entries.intakeId, id), eq(entries.step, `\u0001${x.old}`)));
    await tx.update(intakes).set({ steps: next }).where(eq(intakes.id, id));
    return { ok: "Steps saved." };
  }).then((r) => { refresh(); return r; });
}

export async function saveField(intakeId: string, id: number | null, _: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  const all = await db.select().from(formFields).where(eq(formFields.intakeId, intakeId)).orderBy(asc(formFields.position));
  const old = all.find((x) => x.id === id);
  if (id && !old) return { error: "This question no longer exists." };
  const label = str(f, "label", 160);
  if (!label) return fix({ label: "Please write the question." });
  // The email question always stays an email question, and required: it is how the owner answers.
  const isEmail = old?.type === "email";
  const type = isEmail ? "email" : str(f, "type", 20);
  if (!(FIELD_TYPES as readonly string[]).includes(type)) return fix({ type: "Please choose a kind of answer." });
  const options = type === "select" && !old?.optionsFrom ? lines(f, "options").slice(0, 20) : null;
  if (options && options.length < 2) return fix({ options: "Please give at least two choices, one per line." });
  const row = { label, type: old?.optionsFrom ? "select" : type, required: isEmail || f.get("required") === "on", options };
  if (old) await db.update(formFields).set(row).where(eq(formFields.id, old.id));
  else {
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "question";
    let key = slug;
    for (let n = 2; all.some((x) => x.key === key); n++) key = `${slug}_${n}`;
    await db.insert(formFields).values({ intakeId, key, ...row, position: (all.at(-1)?.position ?? -1) + 1 });
  }
  refresh();
  return { ok: old ? "Saved. It is on your site now." : "Question added." };
}

export async function moveField(intakeId: string, id: number, by: -1 | 1) {
  await requireOwner();
  await db.transaction(async (tx) => {
    const all = await tx.select({ id: formFields.id }).from(formFields).where(eq(formFields.intakeId, intakeId)).orderBy(asc(formFields.position), asc(formFields.id));
    const i = all.findIndex((s) => s.id === id), j = i + by;
    if (i < 0 || j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    for (const [position, s] of all.entries()) await tx.update(formFields).set({ position }).where(eq(formFields.id, s.id));
  });
  refresh();
}

export async function deleteField(id: number) {
  await requireOwner();
  await db.delete(formFields).where(and(eq(formFields.id, id), ne(formFields.type, "email")));
  refresh();
}

// ---- settings ----

export async function saveSettings(_: FormState, f: FormData): Promise<FormState> {
  await requireOwner();
  const errors: Record<string, string> = {};
  const name = str(f, "name", 80), notifyEmail = str(f, "notifyEmail", 254).toLowerCase(), phone = str(f, "phone", 40), showEmail = f.get("showEmail") === "on";
  if (!name) errors.name = "Please fill in the name of your business.";
  if (notifyEmail && !EMAIL.test(notifyEmail)) errors.notifyEmail = "Please enter a valid email address.";
  if (showEmail && !notifyEmail) errors.notifyEmail = "Add an email address to show it on the site.";
  if (phone && phone.replace(/\D/g, "").length < 7) errors.phone = "Please enter a phone number with at least 7 digits.";
  const links: LinkItem[] = [];
  for (const l of lines(f, "links").slice(0, 8)) {
    const [label, url] = l.includes("|") ? l.split("|").map((x) => x.trim()) : [l.replace(/^https:\/\/(www\.)?/, "").split("/")[0], l];
    if (!label || !/^https:\/\/\S+$/.test(url ?? "")) errors.links = "Each link goes on its own line, like: Instagram | https://instagram.com/yourname";
    else links.push({ label, url });
  }
  if (Object.keys(errors).length) return fix(errors);
  await db.update(site).set({ name, oneLiner: str(f, "oneLiner", 240), areaShown: str(f, "areaShown", 160) || null, hours: str(f, "hours", 400) || null, phone: phone || null, notifyEmail: notifyEmail || null, showEmail, links, updatedAt: new Date() }).where(eq(site.id, 1));
  refresh();
  return { ok: "Saved. It is on your site now." };
}

/** Marks what the owner has opened as seen. Its step does not change. */
export async function markSeen(ids: string[]) {
  await requireOwner();
  if (ids.length) await db.update(entries).set({ seenAt: new Date() }).where(inArray(entries.id, ids));
}
