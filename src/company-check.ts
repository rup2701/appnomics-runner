// The company check (vertical-packs/company/specs/contract.md): reads the built pages and fails on any sentence that is not
// in the source, the content or the listed fixes (pack microcopy excepted), on a Sample label, on a block that is off, on a
// number that is not in the content, and on an image the content does not allow. Pure apart from reading files; no model.
//
//   npm run company-check -- runs/<run-folder>      reads <run>/app/.next/server/app/**/*.html (run next build first)
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---- a small HTML reader, enough for the pages Next.js prerenders (same as the Builder's tile checks) ----

export type El = { tag: string; attrs: Record<string, string>; children: (El | string)[] };
const VOID = new Set(["meta", "link", "br", "img", "input", "hr", "source", "wbr", "area", "col", "embed", "param", "track"]);
const RAW = new Set(["script", "style", "template", "noscript"]);
const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&nbsp;|&#160;/g, " ")
   .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&");

export function parseHtml(html: string): El {
  const root: El = { tag: "#root", attrs: {}, children: [] };
  const stack: El[] = [root];
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>|([^<]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const top = stack[stack.length - 1];
    if (m[4] !== undefined) { top.children.push(decode(m[4])); continue; }
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (m[1]) {
      const i = stack.map((e) => e.tag).lastIndexOf(tag);
      if (i > 0) stack.length = i;
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const a of (m[3] ?? "").matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? "");
    const el: El = { tag, attrs, children: [] };
    top.children.push(el);
    if (RAW.has(tag)) {
      const end = html.toLowerCase().indexOf(`</${tag}>`, re.lastIndex);
      re.lastIndex = end < 0 ? html.length : end + tag.length + 3;
    } else if (!VOID.has(tag)) stack.push(el);
  }
  return root;
}

const all = (e: El): El[] => e.children.flatMap((c) => (typeof c === "string" ? [] : [c, ...all(c)]));

// ---- the words the site may use ----

/** Same text for comparing: straight quotes, plain dashes and spaces, lower case. */
/** Text as compared: curly quotes, dashes and spaces made plain, and no space before punctuation (Get Started ! is the same words as Get Started!). */
export const norm = (s: string) =>
  s.replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/[‐-―−]/g, "-").replace(/ /g, " ").replace(/\s+/g, " ").replace(/ ([!?.,;:])/g, "$1").trim().toLowerCase();

const strings = (v: unknown): string[] =>
  typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];

export type CheckInput = {
  /** The built pages: the path and the prerendered HTML. */
  pages: { path: string; html: string }[];
  /** The run's brief (specs/brief.json). */
  brief: { credit?: boolean; blocks?: { off?: string[] }; source?: { pages?: { text: string }[] }; fixes?: { to?: string }[]; content?: unknown };
  /** content/company.json as built (it may hold words the owner added later through Scout). Defaults to the brief's content. */
  content?: unknown;
  /** The year the footer may show. */
  year?: number;
  /** Pictures the owner attached to a change in Scout, placed by the worker in public/art: their own, so allowed (paths like /art/<id>.webp). */
  attached?: string[];
  /** The run was made with the footer credit rule (specs/credit.md): the credit is then required. Sites built before it are left as they are. */
  creditRule?: boolean;
};
export type CheckResult = { ok: boolean; pages: number; sentences: number; microcopy: number; problems: string[] };

const BLOCK_TAGS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "td", "th", "dt", "dd", "blockquote", "figcaption", "div", "section", "article", "header", "footer", "nav", "main", "aside", "address", "button", "label", "ul", "ol", "dl", "table", "thead", "tbody", "tr", "form", "body", "html", "#root", "figure", "details", "summary", "dialog"]);
export const MICRO_MAX_WORDS = 8;
/** The footer credit on every site (vertical-packs/credit.md). */
export const CREDIT_TEXT = "Powered by Appnomics";
const short = (s: string) => (s.length > 90 ? `${s.slice(0, 87)}...` : s);

/** The pieces of visible text, each the inline text of one block element, with whether it is microcopy. */
function pieces(root: El): { text: string; micro: boolean }[] {
  const out: { text: string; micro: boolean }[] = [];
  const visit = (e: El, micro: boolean) => {
    if (e.tag === "head" || e.tag === "svg") return;
    const m = micro || "data-microcopy" in e.attrs;
    if (BLOCK_TAGS.has(e.tag)) {
      // This block's own inline text; nested blocks and microcopy inline elements are their own pieces.
      let own = "";
      const inline = (x: El | string) => {
        if (typeof x === "string") { own += x; return; }
        if (BLOCK_TAGS.has(x.tag) || x.tag === "svg" || x.tag === "head") return;
        if (x.tag === "br") { own += " "; return; }
        // A marked inline element inside source text (a link that says Email us) is its own microcopy piece.
        if (!m && "data-microcopy" in x.attrs) { const t = textInline(x); if (t) out.push({ text: t, micro: true }); return; }
        for (const c of x.children) inline(c);
      };
      for (const c of e.children) inline(c);
      const t = own.replace(/\s+/g, " ").trim();
      if (t) out.push({ text: t, micro: m });
    }
    for (const c of e.children) if (typeof c !== "string") visit(c, m);
  };
  visit(root, false);
  return out;
}
const textInline = (e: El): string => e.children.map((c) => (typeof c === "string" ? c : c.tag === "br" ? " " : textInline(c))).join("").replace(/\s+/g, " ").trim();

const ONLY_MARKS = /^[\s©|·•/\\\-–—→←↗+*&:;,.()[\]'"#!?]*$/;
const sentencesOf = (t: string) => t.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).map((s) => s.trim()).filter(Boolean);
const numbersIn = (t: string) => [...t.matchAll(/\d+/g)].map((m) => m[0]);

export function checkCompany(input: CheckInput): CheckResult {
  const year = input.year ?? new Date().getFullYear();
  const content = input.content ?? input.brief.content;
  const sourceText = (input.brief.source?.pages ?? []).map((p) => p.text.replace(/^## /gm, "")).join("\n");
  const fixes = (input.brief.fixes ?? []).map((f) => f.to ?? "").filter(Boolean);
  const corpus = norm([sourceText, ...strings(content), ...fixes].join("\n"));
  const contentNumbers = new Set(numbersIn(strings(content).join(" ")));
  const off = new Set(input.brief.blocks?.off ?? []);
  // The owner's images the content allows, by their path in public/ (the site may show them through /_next/image?url=...).
  const allowedFiles = new Set([
    ...((content as { images?: { use?: boolean; file?: string }[] } | undefined)?.images ?? []).filter((i) => i.use === true && typeof i.file === "string").map((i) => i.file!),
    ...(input.attached ?? []),
  ]);
  const fileOf = (src: string) => {
    try { const u = new URL(src, "https://site.invalid"); return u.pathname === "/_next/image" ? decodeURIComponent(u.searchParams.get("url") ?? "") : u.pathname; } catch { return src; }
  };
  const problems: string[] = [];
  let sentences = 0, microcopy = 0;
  const seen = new Set<string>();
  const once = (p: string) => { if (!seen.has(p)) { seen.add(p); problems.push(p); } };

  for (const page of input.pages) {
    const root = parseHtml(page.html);
    const els = all(root);
    for (const e of els) {
      const b = e.attrs["data-block"];
      if (b && off.has(b)) once(`${page.path}: block "${b}" is off but is on the page`);
      if ("data-sample" in e.attrs) once(`${page.path}: an element is marked as a sample`);
      if (e.tag === "img" && !allowedFiles.has(fileOf(e.attrs.src ?? ""))) once(`${page.path}: an image (${short(e.attrs.src ?? "")}) is not one of the owner's images in the content`);
    }
    // The Powered by Appnomics credit (specs/credit.md) is on every page, word for word, unless the brief turns it off.
    // A site built before the rule (no specs/credit.md, like Whitecube) is not asked for it, but a credit added there later must be
    // as written too. Only a brief that says credit: false turns it off.
    const credits = els.filter((e) => "data-credit" in e.attrs);
    const right = credits.some((e) => e.tag === "a" && (e.attrs.href ?? "").startsWith("https://appnomics.dev") && textInline(e) === CREDIT_TEXT);
    if (input.brief.credit === false) {
      if (credits.length) once(`${page.path}: the footer credit is on, but the brief turns it off`);
    } else if ((input.creditRule || credits.length) && !right) {
      once(`${page.path}: the footer credit is missing or not as written ("${CREDIT_TEXT}", linked to https://appnomics.dev, see specs/credit.md)`);
    }
    // The page description is read by search engines and link previews, so it must be the company's words too.
    const desc = els.find((e) => e.tag === "meta" && (e.attrs.name === "description" || e.attrs.property === "og:description"))?.attrs.content;
    const checkable = [...pieces(root), ...(desc ? [{ text: desc, micro: false }] : [])];
    for (const p of checkable) {
      if (/\bsamples?\b/i.test(p.text)) once(`${page.path}: shows the word Sample ("${short(p.text)}")`);
      for (const n of numbersIn(p.text)) if (!contentNumbers.has(n) && n !== String(year)) once(`${page.path}: the number ${n} is not in the content ("${short(p.text)}")`);
      if (ONLY_MARKS.test(p.text)) continue;
      if (p.micro) {
        microcopy++;
        const words = p.text.split(/\s+/).filter((w) => /[a-z]/i.test(w)).length;
        if (words > MICRO_MAX_WORDS && !corpus.includes(norm(p.text))) once(`${page.path}: microcopy longer than ${MICRO_MAX_WORDS} words ("${short(p.text)}")`);
        continue;
      }
      for (const s of sentencesOf(p.text)) {
        sentences++;
        if (!corpus.includes(norm(s))) once(`${page.path}: not in the source or the content ("${short(s)}")`);
      }
    }
  }
  return { ok: problems.length === 0, pages: input.pages.length, sentences, microcopy, problems };
}

/**
 * Pages Next.js prerenders with its own words whatever the app does: the server-error page (Next 16 writes its built-in
 * "This page couldn't load" there even when the app has a global-error.tsx). A static site has no server errors to show,
 * and the words are the framework's, not a claim about the company. The not-found page is the app's own and is checked.
 */
export const FRAMEWORK_PAGES = ["/_global-error"];

/** The prerendered pages of a built Next.js app: .next/server/app/**\/*.html, as site paths, without the framework's own pages. */
export async function readBuiltPages(appDir: string): Promise<{ path: string; html: string }[]> {
  const base = path.join(appDir, ".next", "server", "app");
  const files = await readdir(base, { recursive: true }).catch(() => [] as string[]);
  const out: { path: string; html: string }[] = [];
  for (const f of files.map(String).filter((f) => f.endsWith(".html")).sort()) {
    const route = "/" + f.replace(/\\/g, "/").replace(/\.html$/, "").replace(/(^|\/)index$/, "");
    if (FRAMEWORK_PAGES.includes(route)) continue;
    out.push({ path: route === "/" ? "/" : route.replace(/\/$/, ""), html: await readFile(path.join(base, f), "utf8") });
  }
  return out;
}

/** Runs the check on a run folder's built app. */
export async function checkRun(appDir: string, year?: number): Promise<CheckResult> {
  const brief = JSON.parse(await readFile(path.join(appDir, "specs", "brief.json"), "utf8"));
  const content = await readFile(path.join(appDir, "content", "company.json"), "utf8").then(JSON.parse, () => undefined);
  const pages = await readBuiltPages(appDir);
  if (!pages.length) return { ok: false, pages: 0, sentences: 0, microcopy: 0, problems: ["No built pages in .next/server/app: run next build first."] };
  const creditRule = await readFile(path.join(appDir, "specs", "credit.md"), "utf8").then(() => true, () => false);
  const attached = (await readdir(path.join(appDir, "public", "art")).catch(() => [] as string[])).filter((f) => /^[0-9a-f-]{36}\.webp$/i.test(f)).map((f) => `/art/${f}`);
  return checkCompany({ pages, brief, content, year, creditRule, attached });
}

export const formatResult = (r: CheckResult) =>
  `Company check: ${r.ok ? "passed" : "FAILED"} (${r.pages} pages, ${r.sentences} sentences from the source, ${r.microcopy} microcopy pieces)` +
  (r.problems.length ? `\n${r.problems.map((p) => `  - ${p}`).join("\n")}` : "");

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const run = process.argv[2];
  if (!run) { console.error("Usage: npm run company-check -- runs/<run-folder>"); process.exit(1); }
  checkRun(path.join(path.resolve(run), "app")).then((r) => { console.log(formatResult(r)); process.exit(r.ok ? 0 : 1); }, (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
}
