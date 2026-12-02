// The consulting pack's content (vertical-packs/consulting/specs/content.md): one template file in, the site's content files out.
// No model: the owner's words are copied as written. Samples fill whatever the owner left empty, and are marked as samples.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { readBuiltPages } from "./company-check.js";

export type Section = { heading: string; body: string };
export type CaseStudy = {
  title: string; client: string; nameClient: boolean; clientDescribed: string; sector: string; result: string;
  intro: string; sections: Section[]; sample: boolean;
};
export type Plan = { name: string; price: string; length: string; button: string; included: string; details: string; sample: boolean };
export type Named = { name: string; body: string };
export type Post = { title: string; summary: string; link: string; body: string; sample: boolean };

/** What one template file says. Empty strings and empty lists mean the owner left it empty. */
export type Parsed = {
  site: Record<string, string>;
  home: { who: string; outcomes: Named[]; about: string; closing: string };
  work: CaseStudy[];
  playbook: { intro: string; steps: Named[]; principles: Named[] };
  posts: Post[];
  plans: Plan[];
  contact: string;
};

/** The site's content, after the owner's words and the samples are merged. `samples` names the parts that are still samples. */
export type Content = Parsed & { samples: { site: string[]; home: string[]; playbook: string[]; contact: boolean } };

const PARTS = ["Site", "Home", "Work", "Playbook", "Writing", "Plans", "Contact"] as const;
const SITE_FIELDS = ["Name", "Role", "Promise", "Button", "Booking link", "Form link", "Email", "LinkedIn", "Location"];
const CASE_FIELDS = ["Client", "Name the client", "Client described", "Sector", "Result"];
const PLAN_FIELDS = ["Price", "Length", "Button"];
const POST_FIELDS = ["Summary", "Link"];
export const QUOTE_HEADING = "What the client said";

/** A template field name as a content file field: lower case with underscores. */
export const fieldKey = (k: string) => k.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

const trimBlock = (lines: string[]) => lines.join("\n").replace(/^\s*\n/, "").replace(/\s+$/, "");

/** Lines of the form `Field: value` directly under a heading, for the known fields only; the rest is body. */
function takeFields(lines: string[], known: string[]): { fields: Record<string, string>; rest: string[] } {
  const fields: Record<string, string> = {};
  let i = 0;
  for (; i < lines.length; i++) {
    const m = /^([A-Za-z][A-Za-z ]*?):[ \t]*(.*)$/.exec(lines[i]);
    if (!m || !known.includes(m[1])) break;
    fields[fieldKey(m[1])] = m[2].trim();
  }
  return { fields, rest: lines.slice(i) };
}

/** Splits lines at headings of one level (`##` or `###`). Text before the first heading is the lead. */
function splitAt(lines: string[], level: number): { lead: string[]; parts: { heading: string; lines: string[] }[] } {
  const mark = "#".repeat(level) + " ";
  const lead: string[] = [];
  const parts: { heading: string; lines: string[] }[] = [];
  for (const line of lines) {
    if (line.startsWith(mark)) parts.push({ heading: line.slice(mark.length).trim(), lines: [] });
    else (parts.length ? parts[parts.length - 1].lines : lead).push(line);
  }
  return { lead, parts };
}

/** Moves headings up one level: the template's `###` sections are `##` in a content file, `####` becomes `###`. */
const promote = (text: string) => text.replace(/^#(#{2,}) /gm, "$1 ");

/** Reads one filled template (or a samples file). Throws with every problem found, each naming where it is. */
export function parseTemplate(md: string): Parsed {
  const text = md.replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
  const top = splitAt(text.split("\n"), 1);
  const errors: string[] = [];
  const names = top.parts.map((p) => p.heading);
  const unknown = names.filter((n) => !(PARTS as readonly string[]).includes(n));
  if (unknown.length) errors.push(`Unknown part ${unknown.map((u) => `"# ${u}"`).join(", ")}. The parts are ${PARTS.map((p) => `# ${p}`).join(", ")}.`);
  const part = (name: string) => top.parts.find((p) => p.heading === name)?.lines ?? [];

  const site = takeFields(part("Site").map((l) => l.trim()).filter(Boolean), SITE_FIELDS).fields;

  const home = splitAt(part("Home"), 2);
  const homeSection = (h: string) => trimBlock(home.parts.find((p) => p.heading === h)?.lines ?? []);
  const outcomes = splitAt(home.parts.find((p) => p.heading === "Outcomes")?.lines ?? [], 3).parts
    .map((p) => ({ name: p.heading, body: trimBlock(p.lines) }))
    .filter((o) => o.body);

  const work: CaseStudy[] = [];
  for (const p of splitAt(part("Work"), 2).parts) {
    const m = /^Case study:\s*(.*)$/.exec(p.heading);
    if (!m) { errors.push(`Work: "## ${p.heading}" should start with "Case study:".`); continue; }
    const { fields, rest } = takeFields(p.lines, CASE_FIELDS);
    const body = splitAt(rest, 3);
    const sections = body.parts.map((s) => ({ heading: s.heading, body: promote(trimBlock(s.lines)) })).filter((s) => s.body);
    const cs: CaseStudy = {
      title: m[1].trim(), client: fields.client ?? "", nameClient: /^yes$/i.test(fields.name_the_client ?? ""),
      clientDescribed: fields.client_described ?? "", sector: fields.sector ?? "", result: fields.result ?? "",
      intro: promote(trimBlock(body.lead)), sections, sample: false,
    };
    const filled = cs.client || cs.clientDescribed || cs.sector || cs.result || cs.intro || sections.length;
    if (!filled) continue; // an empty block, as in the blank template
    if (!cs.title) errors.push("Work: a case study has no title after \"Case study:\".");
    if (cs.nameClient && !cs.client) errors.push(`Work, "${cs.title}": "Name the client" is yes but "Client" is empty.`);
    if (!cs.nameClient && !cs.clientDescribed) errors.push(`Work, "${cs.title}": fill "Client described" (for example: A Series A logistics company), or set "Name the client" to yes with the client's name.`);
    work.push(cs);
  }

  const pb = splitAt(part("Playbook"), 2);
  const steps: Named[] = [];
  const principles: Named[] = [];
  for (const p of pb.parts) {
    const m = /^(Step|Principle):\s*(.*)$/.exec(p.heading);
    if (!m) { errors.push(`Playbook: "## ${p.heading}" should start with "Step:" or "Principle:".`); continue; }
    const item = { name: m[2].trim(), body: promote(trimBlock(p.lines)) };
    if (item.body) (m[1] === "Step" ? steps : principles).push(item);
  }

  const posts: Post[] = [];
  for (const p of splitAt(part("Writing"), 2).parts) {
    const m = /^Post:\s*(.*)$/.exec(p.heading);
    if (!m) { errors.push(`Writing: "## ${p.heading}" should start with "Post:".`); continue; }
    const { fields, rest } = takeFields(p.lines, POST_FIELDS);
    const post: Post = { title: m[1].trim(), summary: fields.summary ?? "", link: fields.link ?? "", body: promote(trimBlock(rest)), sample: false };
    if (!(post.summary || post.link || post.body)) continue;
    if (!post.title) errors.push("Writing: a post has no title after \"Post:\".");
    if (post.link && !/^https:\/\/\S+$/.test(post.link)) errors.push(`Writing, "${post.title}": "Link" should be a full address starting with https://.`);
    if (post.link && post.body) errors.push(`Writing, "${post.title}": a post with a link lives elsewhere, so leave its body empty (or remove the link to put the post on your site).`);
    posts.push(post);
  }

  const plans: Plan[] = [];
  for (const p of splitAt(part("Plans"), 2).parts) {
    const m = /^Plan:\s*(.*)$/.exec(p.heading);
    if (!m) { errors.push(`Plans: "## ${p.heading}" should start with "Plan:".`); continue; }
    const { fields, rest } = takeFields(p.lines, PLAN_FIELDS);
    const body = splitAt(rest, 3).parts;
    const sec = (h: string) => promote(trimBlock(body.find((s) => s.heading === h)?.lines ?? []));
    const included = sec("What's included").split("\n").filter((l) => !/^\s*-\s*$/.test(l)).join("\n").trim();
    const plan = { name: m[1].trim(), price: fields.price ?? "", length: fields.length ?? "", button: fields.button ?? "", included, details: sec("Details"), sample: false };
    if (!(plan.price || plan.length || plan.button || plan.included || plan.details)) continue;
    plans.push(plan);
  }

  if (errors.length) throw new Error(`The content template has ${errors.length} problem${errors.length > 1 ? "s" : ""}:\n- ${errors.join("\n- ")}`);
  return {
    site,
    home: { who: homeSection("Who I help"), outcomes, about: homeSection("About"), closing: homeSection("Closing") },
    work,
    playbook: { intro: trimBlock(pb.lead), steps, principles },
    posts,
    plans,
    contact: trimBlock(part("Contact")),
  };
}

type Brief = { person?: { name?: string; role?: string; promise?: string; photo?: string | null }; links?: Record<string, string | null>; button?: string };

/**
 * The owner's words where they gave them, the samples everywhere else. A list (case studies, plans, steps, outcomes) is the owner's
 * as soon as they give one item; empty template blocks are ignored. The person and the links come from the template, else the brief.
 */
export function mergeContent(owner: Parsed | null, samples: Parsed, brief: Brief): Content {
  const o = owner ?? parseTemplate("");
  const sampleSite: string[] = [];
  const fromBrief: Record<string, string | null | undefined> = {
    name: brief.person?.name, role: brief.person?.role, promise: brief.person?.promise, button: brief.button,
    booking_link: brief.links?.booking, form_link: brief.links?.form, email: brief.links?.email, linkedin: brief.links?.linkedin, location: brief.links?.location,
  };
  const site: Record<string, string> = {};
  for (const k of SITE_FIELDS.map(fieldKey)) {
    const v = o.site[k] || fromBrief[k] || "";
    if (v) site[k] = v;
    else if (samples.site[k]) { site[k] = samples.site[k]; sampleSite.push(k); }
  }
  if (brief.person?.photo) site.photo = brief.person.photo;

  const homeSamples: string[] = [];
  const pick = <T,>(mine: T, theirs: T, empty: boolean, label: string, into: string[]) => (empty ? (into.push(label), theirs) : mine);
  const home = {
    who: pick(o.home.who, samples.home.who, !o.home.who, "who", homeSamples),
    outcomes: pick(o.home.outcomes, samples.home.outcomes, !o.home.outcomes.length, "outcomes", homeSamples),
    about: pick(o.home.about, samples.home.about, !o.home.about, "about", homeSamples),
    closing: pick(o.home.closing, samples.home.closing, !o.home.closing, "closing", homeSamples),
  };
  const pbSamples: string[] = [];
  const playbook = {
    intro: pick(o.playbook.intro, samples.playbook.intro, !o.playbook.intro, "intro", pbSamples),
    steps: pick(o.playbook.steps, samples.playbook.steps, !o.playbook.steps.length, "steps", pbSamples),
    principles: pick(o.playbook.principles, samples.playbook.principles, !o.playbook.principles.length, "principles", pbSamples),
  };
  return {
    site,
    home,
    work: o.work.length ? o.work : samples.work.map((w) => ({ ...w, sample: true })),
    playbook,
    posts: o.posts.length ? o.posts : samples.posts.map((p) => ({ ...p, sample: true })),
    plans: o.plans.length ? o.plans : samples.plans.map((p) => ({ ...p, sample: true })),
    contact: o.contact || samples.contact,
    samples: { site: sampleSite, home: homeSamples, playbook: pbSamples, contact: !o.contact },
  };
}

/** A web address part from a title: lower case, dashes, at most 60 characters, made unique with -2, -3. */
export function slugs(titles: string[]): string[] {
  const seen = new Map<string, number>();
  return titles.map((t) => {
    const base = t.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "") || "item";
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}

/** YAML front matter, with every string as a JSON string (valid YAML) so no owner text can break it. */
function file(fields: Record<string, string | number | boolean | string[]>, body: string): string {
  const lines = Object.entries(fields).map(([k, v]) => `${k}: ${typeof v === "string" ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map((x) => JSON.stringify(x)).join(", ")}]` : String(v)}`);
  return `---\n${lines.join("\n")}\n---\n${body ? `\n${body}\n` : ""}`;
}

const named = (level: number, items: Named[], prefix = "") => items.map((i) => `${"#".repeat(level)} ${prefix}${i.name}\n\n${i.body}`).join("\n\n");

/** The content files, by path under content/, as specs/content.md describes them. */
export function contentFiles(c: Content): Record<string, string> {
  const files: Record<string, string> = {};
  const siteSample = c.samples.site.length > 0 && c.samples.site.length === Object.keys(c.site).length;
  files["site.md"] = file({ sample: siteSample, sample_fields: c.samples.site, ...c.site }, "");
  const homeBody = [
    c.home.who && `## Who I help\n\n${c.home.who}`,
    c.home.outcomes.length && `## Outcomes\n\n${named(3, c.home.outcomes)}`,
    c.home.about && `## About\n\n${c.home.about}`,
    c.home.closing && `## Closing\n\n${c.home.closing}`,
  ].filter(Boolean).join("\n\n");
  files["home.md"] = file({ sample: c.samples.home.length === 4, sample_sections: c.samples.home }, homeBody);
  const workSlugs = slugs(c.work.map((w) => w.title));
  c.work.forEach((w, i) => {
    const fields: Record<string, string | number | boolean> = { sample: w.sample, title: w.title, name_client: w.nameClient };
    if (w.nameClient) fields.client = w.client;
    if (w.clientDescribed) fields.client_described = w.clientDescribed;
    if (w.sector) fields.sector = w.sector;
    if (w.result) fields.result = w.result;
    fields.order = i + 1;
    const body = [w.intro, ...w.sections.map((s) => `## ${s.heading}\n\n${s.body}`)].filter(Boolean).join("\n\n");
    files[`work/${workSlugs[i]}.md`] = file(fields, body);
  });
  const pbBody = [c.playbook.intro, named(2, c.playbook.steps, "Step: "), named(2, c.playbook.principles, "Principle: ")].filter(Boolean).join("\n\n");
  files["playbook.md"] = file({ sample: c.samples.playbook.length === 3, sample_sections: c.samples.playbook }, pbBody);
  const postSlugs = slugs(c.posts.map((p) => p.title));
  c.posts.forEach((p, i) => {
    files[`posts/${postSlugs[i]}.md`] = file({ sample: p.sample, title: p.title, summary: p.summary, link: p.link, order: i + 1 }, p.body);
  });
  const planSlugs = slugs(c.plans.map((p) => p.name));
  c.plans.forEach((p, i) => {
    const fields: Record<string, string | number | boolean> = { sample: p.sample, name: p.name, price: p.price || "On request" };
    if (p.length) fields.length = p.length;
    if (p.button) fields.button = p.button;
    fields.order = i + 1;
    const body = [p.included && `## What's included\n\n${p.included}`, p.details && `## Details\n\n${p.details}`].filter(Boolean).join("\n\n");
    files[`plans/${planSlugs[i]}.md`] = file(fields, body);
  });
  files["contact.md"] = file({ sample: c.samples.contact }, c.contact);
  return files;
}

/** Results with a figure in them are claims for the owner to confirm (contract.md). Only the owner's case studies count. */
export const claims = (c: Content) =>
  c.work.filter((w) => !w.sample && /\d/.test(w.result)).map((w) => ({ what: "case study result", where: w.title, text: w.result, confirmed: false }));

/** The review list for the owner: what is still a sample, links not set, and claims to confirm. Written to content/review.json. */
export function review(c: Content) {
  const placeholders: string[] = [];
  if (!c.site.booking_link) placeholders.push("Set your link: the main button goes to the contact page until you add your booking link.");
  if (!c.site.form_link) placeholders.push("Set your form: the contact form cannot send until you add your form link.");
  if (c.work.some((w) => w.sample)) placeholders.push("Work: the case studies are samples. Replace them with yours through the content template.");
  if (c.posts.some((p) => p.sample)) placeholders.push("Writing: the posts are samples. Replace them with yours, or links to your posts elsewhere, through the content template.");
  if (c.plans.some((p) => p.sample)) placeholders.push("Plans: the plans are samples. Replace them with yours through the content template.");
  if (c.samples.home.length) placeholders.push(`Home: still samples: ${c.samples.home.join(", ")}.`);
  if (c.samples.playbook.length) placeholders.push(`Playbook: still samples: ${c.samples.playbook.join(", ")}.`);
  if (c.samples.contact) placeholders.push("Contact: the note is a sample.");
  return { placeholders, claims: claims(c) };
}

/** A summary with counts only, never the owner's words, so it can be shown or shared safely. */
export function report(c: Content): string {
  const mine = (n: number, total: number) => `${n} of ${total} from you`;
  const ownWork = c.work.filter((w) => !w.sample);
  const ownPlans = c.plans.filter((p) => !p.sample);
  const ownPosts = c.posts.filter((p) => !p.sample);
  return [
    `Site: ${Object.keys(c.site).length - c.samples.site.length} fields set${c.site.booking_link ? "" : ", no booking link"}${c.site.form_link ? "" : ", no form link"}`,
    `Home: ${mine(4 - c.samples.home.length, 4)} sections${c.samples.home.length ? ` (samples: ${c.samples.home.join(", ")})` : ""}`,
    `Work: ${ownWork.length ? `${ownWork.length} case studies from you (${ownWork.filter((w) => w.nameClient).length} named, ${ownWork.filter((w) => !w.nameClient).length} described)` : `${c.work.length} samples`}`,
    `Results with figures to confirm: ${claims(c).length}`,
    `Playbook: ${mine(3 - c.samples.playbook.length, 3)} parts, ${c.playbook.steps.length} steps, ${c.playbook.principles.length} principles`,
    `Writing: ${ownPosts.length ? `${ownPosts.length} posts from you (${ownPosts.filter((p) => p.link).length} linked elsewhere)` : `${c.posts.length} samples`}`,
    `Plans: ${ownPlans.length ? `${ownPlans.length} from you, ${ownPlans.filter((p) => !p.price).length} On request` : `${c.plans.length} samples`}`,
    `Contact: ${c.samples.contact ? "sample note" : "your note"}`,
  ].join("\n");
}

type Pages = { work?: boolean; playbook?: boolean; writing?: boolean; plans?: boolean };

/** Every path the site should answer, for the deploy check: the pages that are on and have something to show, and every case study. */
export function pagePaths(c: Content, pages: Pages = {}): string[] {
  const out = ["/"];
  if (pages.work !== false && c.work.length) out.push("/work", ...slugs(c.work.map((w) => w.title)).map((s) => `/work/${s}`));
  if (pages.playbook !== false) out.push("/playbook");
  if (pages.writing !== false && c.posts.length) {
    const s = slugs(c.posts.map((p) => p.title));
    out.push("/writing", ...c.posts.flatMap((p, i) => (p.link ? [] : [`/writing/${s[i]}`])));
  }
  if (pages.plans !== false && c.plans.length) out.push("/plans");
  out.push("/contact");
  return out;
}

/** The samples file for a role, falling back to the CTO samples until the others are written (SPEC_GAPS.md). */
export async function readSamples(packDir: string, role: string | undefined): Promise<Parsed> {
  const tryRead = (r: string) => readFile(path.join(packDir, "samples", `${r}.md`), "utf8");
  const md = await tryRead(role && /^[a-z]+$/.test(role) ? role : "cto").catch(() => tryRead("cto"));
  return parseTemplate(md);
}

/** Builds the content from the brief, the samples and an optional filled template, and writes it to <appDir>/content (replacing what was there). */
export async function writeContent(opts: { appDir: string; packDir: string; brief: Brief & { samples?: string; person?: { role_kind?: string } }; template?: string }): Promise<Content> {
  const samples = await readSamples(opts.packDir, opts.brief.samples ?? opts.brief.person?.role_kind);
  const owner = opts.template ? parseTemplate(opts.template) : null;
  const content = mergeContent(owner, samples, opts.brief);
  const dir = path.join(opts.appDir, "content");
  await rm(dir, { recursive: true, force: true });
  for (const [rel, text] of Object.entries(contentFiles(content))) {
    await mkdir(path.dirname(path.join(dir, rel)), { recursive: true });
    await writeFile(path.join(dir, rel), text);
  }
  await writeFile(path.join(dir, "review.json"), JSON.stringify(review(content), null, 2) + "\n");
  return content;
}

/** The paths to check on a deployed consulting site, from the content files on disk: case study pages are named after their files. */
export async function pagePathsOnDisk(appDir: string, pages: Pages = {}): Promise<string[]> {
  const { readdir } = await import("node:fs/promises");
  const list = (d: string) => readdir(path.join(appDir, "content", d)).then((f) => f.filter((x) => x.endsWith(".md")).sort(), () => [] as string[]);
  const work = await list("work");
  const plans = await list("plans");
  const posts = await list("posts");
  // A post with a link lives elsewhere and has no page here.
  const hasLink = async (f: string) => /^link: *"https:/m.test(await readFile(path.join(appDir, "content", "posts", f), "utf8"));
  const postPages: string[] = [];
  for (const f of posts) if (!(await hasLink(f))) postPages.push(`/writing/${f.slice(0, -3)}`);
  const out = ["/"];
  if (pages.work !== false && work.length) out.push("/work", ...work.map((f) => `/work/${f.slice(0, -3)}`));
  if (pages.playbook !== false) out.push("/playbook");
  if (pages.writing !== false && posts.length) out.push("/writing", ...postPages);
  if (pages.plans !== false && plans.length) out.push("/plans");
  out.push("/contact");
  return out;
}

/** Every file under <appDir>/content, so a run can put them back if the agent changed them. Null for a site with no content files (every pack but consulting and company). */
export async function snapshotContent(appDir: string): Promise<Map<string, string> | null> {
  const { access, readdir } = await import("node:fs/promises");
  const dir = path.join(appDir, "content");
  const has = (f: string) => access(path.join(dir, f)).then(() => true, () => false);
  if (!(await has("site.md")) && !(await has("company.json"))) return null;
  const files = await readdir(dir, { recursive: true, withFileTypes: true }).catch(() => null);
  if (!files) return null;
  const snap = new Map<string, string>();
  for (const f of files) if (f.isFile()) {
    const full = path.join(f.parentPath, f.name);
    snap.set(path.relative(dir, full), await readFile(full, "utf8"));
  }
  return snap;
}

/** Puts content/ back exactly as it was. Returns true when anything had changed. */
export async function restoreContent(appDir: string, snap: Map<string, string>): Promise<boolean> {
  const now = await snapshotContent(appDir);
  const same = now && now.size === snap.size && [...snap].every(([k, v]) => now.get(k) === v);
  if (same) return false;
  const dir = path.join(appDir, "content");
  await rm(dir, { recursive: true, force: true });
  for (const [rel, text] of snap) {
    await mkdir(path.dirname(path.join(dir, rel)), { recursive: true });
    await writeFile(path.join(dir, rel), text);
  }
  return true;
}

/**
 * A consulting or company site has several pages: every one of them must answer 200, not only the home page.
 * Consulting pages come from the content files; a company site's pages are the ones its build prerendered (the agent chose them).
 * Returns the paths that did not answer, with their status. Other packs have nothing to check here.
 */
export async function checkPages(siteUrl: string, appDir: string, fetcher: typeof fetch = fetch): Promise<{ checked: number; failed: string[] }> {
  const brief = JSON.parse(await readFile(path.join(appDir, "specs", "brief.json"), "utf8").catch(() => "{}"));
  const kind = brief?.site?.kind;
  if (kind !== "consulting" && kind !== "company") return { checked: 0, failed: [] };
  const paths = kind === "company"
    ? (await readBuiltPages(appDir)).map((p) => p.path).filter((p) => p !== "/_not-found")
    : await pagePathsOnDisk(appDir, brief.pages ?? {});
  const failed: string[] = [];
  for (const p of paths) {
    const r = await fetcher(siteUrl + p).catch(() => null);
    if (r?.status !== 200) failed.push(`${p} (${r ? r.status : "no answer"})`);
  }
  return { checked: paths.length, failed };
}
