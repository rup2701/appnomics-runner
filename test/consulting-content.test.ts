// The consulting content script: template in, content files out, word for word, with samples for what the owner left empty. No model.
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  checkPages, contentFiles, mergeContent, pagePaths, pagePathsOnDisk, parseTemplate, readSamples, report, restoreContent, review, slugs, snapshotContent, writeContent,
} from "../src/consulting-content.js";
import { createWorkspace } from "../src/workspace.js";
import { systemPrompt } from "../src/agent.js";
import { STATIC_KINDS } from "../src/kind.js";

const root = path.resolve(import.meta.dirname, "..");
const pack = path.join(root, "vertical-packs", "consulting");
const read = (...p: string[]) => readFile(path.join(pack, ...p), "utf8");
const pass = (name: string) => console.log(`PASS ${name}`);
const brief = JSON.parse(await read("brief.example.json"));
const samples = await readSamples(pack, "cto");
const example = parseTemplate(await read("content", "example.md"));

// The filled example reads back as written.
{
  assert.equal(example.site.name, "Jordan Avery");
  assert.equal(example.site.booking_link, "");
  assert.equal(example.work.length, 2);
  const [first, second] = example.work;
  assert.equal(first.title, "Cutting burn ahead of a Series B");
  assert.equal(first.nameClient, false);
  assert.equal(first.clientDescribed, "A Series A logistics company");
  assert.deepEqual(first.sections.map((s) => s.heading), ["Context", "Problem", "What I did", "Result"], "the empty quote section is dropped");
  assert.equal(second.nameClient, true);
  assert.equal(second.client, "Harbor and Pine Outfitters");
  assert.deepEqual(second.sections.map((s) => s.heading).at(-1), "What the client said");
  assert.equal(example.playbook.steps.length, 4);
  assert.equal(example.playbook.principles.length, 2);
  assert.match(example.playbook.intro, /^I work the same way/);
  assert.deepEqual(example.plans.map((p) => [p.name, p.price]), [["Monthly retainer", "On request"], ["Raise preparation", ""]]);
  assert.match(example.plans[0].included, /^- Two days a month/);
  assert.match(example.contact, /^Tell me a little/);
  assert.deepEqual(example.posts.map((p) => [p.title, p.link]), [["Why your forecast needs reasons", ""], ["Thirteen weeks of cash, every Monday", "https://example.com/posts/thirteen-weeks-of-cash"]]);
  assert.match(example.posts[0].body, /^Every number in a forecast/);
  assert.match(example.posts[0].body, /\n## How I write them\n/, "a post's ### headings move up one level");
  assert.equal(example.posts[1].body, "");
  pass("the filled example is read as written");
}

// The blank template is all empty, so a site from it is all samples (except the button's default words).
{
  const blank = parseTemplate(await read("content", "template.md"));
  assert.equal(blank.work.length, 0);
  assert.equal(blank.plans.length, 0);
  assert.equal(blank.posts.length, 0);
  assert.equal(blank.playbook.steps.length + blank.playbook.principles.length, 0);
  assert.equal(blank.home.who + blank.home.about + blank.home.closing + blank.contact, "");
  assert.equal(blank.home.outcomes.length, 0);
  const c = mergeContent(blank, samples, brief);
  assert.ok(c.work.every((w) => w.sample) && c.plans.every((p) => p.sample) && c.posts.every((p) => p.sample));
  assert.equal(c.posts.length, 3);
  assert.ok(c.posts.every((p) => p.link === "" && p.body), "sample posts are written on the site, never links");
  assert.deepEqual(c.samples.home, ["who", "outcomes", "about", "closing"]);
  assert.deepEqual(c.samples.playbook, ["intro", "steps", "principles"]);
  assert.equal(c.samples.contact, true);
  pass("the blank template gives a site of samples");
}

// The owner's words win, list by list and section by section; samples fill the rest.
{
  const partial = parseTemplate("# Home\n\n## About\nMy own about.\n\n# Work\n\n## Case study: Mine\nName the client: no\nClient described: A fintech\nResult: Grew revenue 40%\n\n### The challenge\nHard.\n\n### Lessons\nMany.\n");
  const c = mergeContent(partial, samples, brief);
  assert.equal(c.home.about, "My own about.");
  assert.deepEqual(c.samples.home, ["who", "outcomes", "closing"]);
  assert.equal(c.work.length, 1, "one case study from the owner replaces all the samples");
  assert.equal(c.work[0].sample, false);
  assert.deepEqual(c.work[0].sections.map((s) => s.heading), ["The challenge", "Lessons"], "the owner's own headings, in order");
  assert.ok(c.plans.every((p) => p.sample), "plans stay samples");
  assert.equal(c.site.name, "Alex Morgan", "the person comes from the brief when the template does not say");
  assert.deepEqual(review(c).claims, [{ what: "case study result", where: "Mine", text: "Grew revenue 40%", confirmed: false }]);
  pass("owner words win per list and per section, and results with figures become claims");
}

// Problems stop with a message that says where, and never silently drop a case study.
{
  assert.throws(() => parseTemplate("# Work\n\n## Case study: A\nName the client: yes\nResult: Done\n"), /"A": "Name the client" is yes but "Client" is empty/);
  assert.throws(() => parseTemplate("# Work\n\n## Case study: B\nResult: Done\n"), /"B": fill "Client described"/);
  assert.throws(() => parseTemplate("# Wrok\n"), /Unknown part "# Wrok"/);
  assert.throws(() => parseTemplate("# Plans\n\n## Retainer\nPrice: 1\n"), /should start with "Plan:"/);
  assert.throws(() => parseTemplate("# Writing\n\n## My post\nSummary: x\n"), /should start with "Post:"/);
  assert.throws(() => parseTemplate("# Writing\n\n## Post: P\nLink: substack.com/p\n"), /"P": "Link" should be a full address/);
  assert.throws(() => parseTemplate("# Writing\n\n## Post: Q\nLink: https://x.test/q\n\nA body.\n"), /"Q": a post with a link lives elsewhere/);
  pass("template problems stop the script and say where");
}

// The content files: front matter that cannot be broken by the owner's text, bodies word for word, headings moved up one level.
{
  const tricky = parseTemplate('# Work\n\n## Case study: Quotes "and": colons\nName the client: no\nClient described: A shop\n\n### Story\nLine one.\n\n#### A detail\nLine two.\n');
  const files = contentFiles(mergeContent(tricky, samples, brief));
  const cs = files["work/quotes-and-colons.md"];
  assert.ok(cs, "the case study file is named after its title");
  assert.match(cs, /^---\nsample: false\ntitle: "Quotes \\"and\\": colons"\nname_client: false\nclient_described: "A shop"\norder: 1\n---\n/);
  assert.match(cs, /\n## Story\n\nLine one\.\n\n### A detail\nLine two\.\n$/);
  assert.equal(/^client:/m.test(cs), false, "an unnamed client's field is never written");
  for (const name of ["site.md", "home.md", "playbook.md", "contact.md"]) assert.ok(files[name], name);
  assert.ok(Object.keys(files).some((f) => f.startsWith("plans/")));
  const sample = contentFiles(mergeContent(null, samples, brief));
  assert.ok(Object.entries(sample).filter(([k]) => k.startsWith("work/") || k.startsWith("plans/")).every(([, v]) => v.startsWith("---\nsample: true\n")));
  assert.match(sample["plans/advisory.md"], /\nprice: "On request"\n/);
  assert.match(sample["posts/rebuild-or-refactor.md"], /^---\nsample: true\ntitle: "Rebuild or refactor\?"\nsummary: "[^"]+"\nlink: ""\norder: 2\n---\n\nMost teams/);
  const linked = contentFiles(mergeContent(example, samples, brief))["posts/thirteen-weeks-of-cash-every-monday.md"];
  assert.equal(linked, '---\nsample: false\ntitle: "Thirteen weeks of cash, every Monday"\nsummary: "The one report I set up first at every company."\nlink: "https://example.com/posts/thirteen-weeks-of-cash"\norder: 2\n---\n', "a linked post has no body");
  pass("content files have safe front matter, the owner's words and the sample marks");
}

// Slugs are unique and safe; page paths follow the pages that are on and what there is to show.
{
  assert.deepEqual(slugs(["Same", "Same", "Café & Co!", ""]), ["same", "same-2", "cafe-co", "item"]);
  const c = mergeContent(example, samples, brief);
  assert.deepEqual(pagePaths(c), ["/", "/work", "/work/cutting-burn-ahead-of-a-series-b", "/work/raise-preparation-in-six-weeks", "/playbook", "/writing", "/writing/why-your-forecast-needs-reasons", "/plans", "/contact"], "a linked post has no page");
  assert.deepEqual(pagePaths(c, { work: false, playbook: false, writing: false, plans: false }), ["/", "/contact"]);
  pass("slugs are unique and page paths follow the pages that are on");
}

// The report gives counts only, never the owner's words.
{
  const text = report(mergeContent(example, samples, brief));
  assert.match(text, /Work: 2 case studies from you \(1 named, 1 described\)/);
  assert.match(text, /Plans: 2 from you, 1 On request/);
  assert.match(text, /Writing: 2 posts from you \(1 linked elsewhere\)/);
  for (const words of ["Jordan", "Cutting burn", "Harbor", "logistics", "retainer", "Tell me a little", "forecast", "example.com"]) assert.equal(text.includes(words), false, `the report does not show "${words}"`);
  pass("the report shows counts, not the owner's words");
}

// A consulting run gets its content files before the agent starts, the agent is told not to touch them, and a change is put back.
{
  assert.ok(STATIC_KINDS.includes("consulting"));
  const runs = await mkdtemp(path.join(os.tmpdir(), "consulting-run-"));
  const ws = await createWorkspace({ prompt: "consulting test", specsDir: path.join(pack, "specs"), brief, runsDir: runs, skipDb: true, contentTemplate: await read("content", "example.md") });
  assert.match(ws.contentReport ?? "", /2 case studies from you/);
  const files = (await readdir(path.join(ws.appDir, "content"), { recursive: true })).sort();
  assert.ok(files.includes("site.md") && files.includes(path.join("work", "cutting-burn-ahead-of-a-series-b.md")) && files.includes("review.json"));
  assert.deepEqual(await pagePathsOnDisk(ws.appDir, brief.pages), ["/", "/work", "/work/cutting-burn-ahead-of-a-series-b", "/work/raise-preparation-in-six-weeks", "/playbook", "/writing", "/writing/why-your-forecast-needs-reasons", "/plans", "/contact"]);

  const prompt = systemPrompt({ staticSite: true, contentFiles: true });
  assert.match(prompt, /Never create, edit, move or delete anything in content\//);
  assert.equal(prompt.includes("src/content/site.ts, written from the brief"), false);
  assert.equal(systemPrompt({ staticSite: true }).includes("content/ as Markdown"), false, "other packs are unchanged");

  const snap = await snapshotContent(ws.appDir);
  assert.ok(snap);
  assert.equal(await restoreContent(ws.appDir, snap!), false, "nothing changed, nothing restored");
  await writeFile(path.join(ws.appDir, "content", "home.md"), "rewritten by an agent");
  await writeFile(path.join(ws.appDir, "content", "extra.md"), "new file");
  assert.equal(await restoreContent(ws.appDir, snap!), true);
  assert.equal(await readFile(path.join(ws.appDir, "content", "home.md"), "utf8"), snap!.get("home.md"));
  assert.equal((await readdir(path.join(ws.appDir, "content"))).includes("extra.md"), false);

  const other = await createWorkspace({ prompt: "showcase", specsDir: path.join(root, "vertical-packs", "product-showcase", "specs"), brief: { site: { name: "X", kind: "product-showcase" } }, runsDir: runs, skipDb: true });
  assert.equal(other.contentReport, undefined);
  assert.equal(await snapshotContent(other.appDir), null, "no content files for other packs");
  pass("a consulting run starts with content files, the agent is told to leave them, and changes are put back");
}

// The deploy check asks for every page and names the ones that do not answer.
{
  const runs = await mkdtemp(path.join(os.tmpdir(), "consulting-pages-"));
  const ws = await createWorkspace({ prompt: "pages", specsDir: path.join(pack, "specs"), brief, runsDir: runs, skipDb: true });
  const asked: string[] = [];
  const fake = (async (url: string) => { asked.push(url); return { status: url.endsWith("/plans") ? 404 : 200 }; }) as unknown as typeof fetch;
  const r = await checkPages("https://x.test", ws.appDir, fake);
  assert.equal(r.checked, asked.length);
  assert.ok(asked.includes("https://x.test/work/steadying-a-platform-before-a-growth-push"));
  assert.ok(asked.includes("https://x.test/writing/rebuild-or-refactor"));
  assert.deepEqual(r.failed, ["/plans (404)"]);
  const showcaseDir = (await createWorkspace({ prompt: "s", specsDir: path.join(root, "vertical-packs", "product-showcase", "specs"), brief: { site: { kind: "product-showcase" } }, runsDir: runs, skipDb: true })).appDir;
  assert.deepEqual(await checkPages("https://x.test", showcaseDir, fake), { checked: 0, failed: [] });
  pass("the deploy check asks for every consulting page and names the failures");
}

// The CTO samples become a whole site, marked as samples throughout.
{
  const dir = await mkdtemp(path.join(os.tmpdir(), "consulting-samples-"));
  const c = await writeContent({ appDir: dir, packDir: pack, brief });
  assert.equal(c.work.length, 3);
  assert.equal(c.plans.length, 3);
  const rv = JSON.parse(await readFile(path.join(dir, "content", "review.json"), "utf8"));
  assert.ok(rv.placeholders.some((p: string) => p.startsWith("Set your link")));
  assert.ok(rv.placeholders.some((p: string) => p.startsWith("Writing: the posts are samples")));
  assert.equal(c.posts.length, 3);
  assert.deepEqual(rv.claims, [], "samples make no claims");
  const cfo = await readSamples(pack, "cfo");
  assert.equal(cfo.work[0].title, "Getting the monthly close under control", "a CFO starts from the CFO samples");
  const unknownRole = await readSamples(pack, "ceo");
  assert.equal(unknownRole.work[0].title, samples.work[0].title, "a role without its own samples starts from the CTO samples");
  pass("the CTO samples make a whole site marked as samples");
}
