// The company pack's content (vertical-packs/company/specs/content.md): the brief's content, written word for word into
// content/company.json before the agent starts. No model. The look rules come from the consulting pack and are copied into the run.
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export type CompanyBrief = {
  site?: { kind?: string; name?: string };
  content?: Record<string, unknown> & { name?: unknown };
  blocks?: { off?: string[] };
  fixes?: unknown[];
  dropped?: unknown[];
  not_found?: unknown[];
  noticed?: unknown[];
  source?: { pages?: { url: string; text: string }[] };
  onboarding?: { visitor_goal?: string; booking_url?: string | null; contact_form?: boolean; buttons?: { label?: unknown; goal?: unknown; page?: unknown }[] };
  /** Added by the Builder's worker: the address the contact form posts to (the Builder saves the message and emails the owner). */
  contact_form?: { endpoint?: string };
};

type FormField = { name: string; label: string; type: string; required: boolean; options?: string[] };
/** The form the site offers when the owner wants one and the current site had none. Its labels are microcopy. */
export const DEFAULT_FORM_FIELDS: FormField[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  { name: "message", label: "Message", type: "textarea", required: true },
];
const isHttps = (u: unknown): u is string => typeof u === "string" && /^https:\/\/\S+$/.test(u);

/**
 * content/site.json: how visitors get in touch. The main button (visitor_goal), the booking link, and the contact form with the
 * address it posts to and its fields (the current site's own form from content.contact.form, else Name, Email and Message).
 * A form needs an address from the Builder: without one (a run from the command line) there is no form, and review.json says so.
 */
export type OwnerButton = { label: string; goal?: string; page?: string | null };
const GOALS = ["email", "call", "visit", "book", "form"];

/** The owner's own buttons, labels word for word (the first is the main button); anything malformed is left out. */
function ownerButtons(raw: unknown): OwnerButton[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 3).flatMap((b): OwnerButton[] => {
    const label = typeof b?.label === "string" ? b.label.trim() : "";
    if (!label || label.length > 40) return [];
    if (typeof b.goal === "string" && GOALS.includes(b.goal)) return [{ label, goal: b.goal }];
    return [{ label, page: typeof b.page === "string" && b.page.startsWith("/") ? b.page.slice(0, 200) : null }];
  });
}

export function siteSettings(brief: CompanyBrief): { visitor_goal: string; booking_url: string | null; contact_form: { endpoint: string; fields: FormField[]; submit: string | null } | null; buttons: OwnerButton[]; notes: string[] } {
  const o = brief.onboarding ?? {};
  const notes: string[] = [];
  const booking = isHttps(o.booking_url) ? o.booking_url : null;
  const endpoint = isHttps(brief.contact_form?.endpoint) ? brief.contact_form!.endpoint! : null;
  const source = ((brief.content?.contact ?? {}) as { form?: { fields?: FormField[]; submit?: string | null } | null }).form;
  if (o.contact_form && !endpoint) notes.push("The owner wants a contact form, but this run has no address for it to post to, so the site has none yet.");
  const form = o.contact_form && endpoint ? { endpoint, fields: source?.fields?.length ? source.fields : DEFAULT_FORM_FIELDS, submit: source?.submit ?? null } : null;
  // A main button that cannot work falls back to the contact page, which always exists.
  let goal = o.visitor_goal ?? "email";
  if (goal === "form" && !form) goal = "visit";
  // A form button with no form to open goes to the contact page, like the main button.
  const buttons = ownerButtons(o.buttons).map((b) => (b.goal === "form" && !form ? { ...b, goal: "visit" } : b));
  return { visitor_goal: goal, booking_url: booking, contact_form: form, buttons, notes };
}

export const isCompanyBrief = (b: unknown): b is CompanyBrief => (b as CompanyBrief | null)?.site?.kind === "company";

/** The blocks the site may mark with data-block (specs/contract.md). */
export const BLOCKS = ["intro", "offerings", "story", "partners", "team", "careers", "contact", "proof"] as const;

const countOf = (v: unknown, key?: string): number => {
  const x = key && v && typeof v === "object" ? (v as Record<string, unknown>)[key] : v;
  return Array.isArray(x) ? x.length : 0;
};

/** Writes content/company.json and content/review.json from the brief, replacing what was there. Throws when the brief has no content name. */
export async function writeCompanyContent(appDir: string, brief: CompanyBrief): Promise<string> {
  const c = brief.content;
  if (!c || typeof c.name !== "string" || !c.name.trim()) throw new Error("brief.json: content.name is missing, so there is no company to build.");
  const dir = path.join(appDir, "content");
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "company.json"), JSON.stringify(c, null, 2) + "\n");
  const { notes, ...settings } = siteSettings(brief);
  await writeFile(path.join(dir, "site.json"), JSON.stringify(settings, null, 2) + "\n");
  const review = {
    blocks_off: brief.blocks?.off ?? [],
    not_found: brief.not_found ?? [],
    fixes: brief.fixes ?? [],
    dropped: brief.dropped ?? [],
    noticed: [...((brief.noticed ?? []) as unknown[]), ...notes],
  };
  await writeFile(path.join(dir, "review.json"), JSON.stringify(review, null, 2) + "\n");
  // Counts only, never the words.
  return [
    `offerings ${countOf(c.offerings, "items")}`,
    `sections ${countOf(c.sections)}`,
    `people ${countOf(c.team, "people")}`,
    `partners ${countOf(c.partners, "items")}`,
    `roles ${countOf(c.careers, "roles")}`,
    `blocks off: ${(brief.blocks?.off ?? []).join(", ") || "none"}`,
  ].join("\n");
}

/** Copies the consulting pack's look rules and taste into the run's specs, as look-base.md and taste.md (company/specs/look.md reads them). */
export async function copyLookBase(packsDir: string, appDir: string): Promise<void> {
  const from = path.join(packsDir, "consulting", "specs");
  await copyFile(path.join(from, "look.md"), path.join(appDir, "specs", "look-base.md"));
  await copyFile(path.join(from, "taste.md"), path.join(appDir, "specs", "taste.md"));
}

/** One focused pass when the company check fails: the problems, and the rule that the words are the company's own. */
export const companyFixMessage = (problems: string[]) => `The site is built. The company check read every built page and found these problems:
${problems.slice(0, 40).map((p) => `- ${p}`).join("\n")}
Fix each one in the page code, not in content/ (you cannot change content/company.json). The rules are in specs/contract.md:
1. A sentence that is not in the content must come out, or be replaced by the content's own words, exactly as written. Never reword the content to make it fit.
2. Navigation, labels, buttons and footer labels are microcopy: mark the element that holds each with data-microcopy, keep each at most eight words with no digits (the footer year excepted) and no facts about the company.
3. A block listed as off, a Sample label, an image or a number not in the content must not be on any page.
Run 'npx tsc --noEmit' and 'npm run build' once each, commit, and append a section headed 'Company check' to AGENT_LOG.md saying what you changed. Finish by replying with one short paragraph.`;

/** The run's brief, from specs/brief.json. Null when it cannot be read. */
export async function readRunBrief(appDir: string): Promise<unknown> {
  try { return JSON.parse(await readFile(path.join(appDir, "specs", "brief.json"), "utf8")); } catch { return null; }
}
