// The company pack: content copied word for word from the brief, the consulting look rules copied into the run,
// and the company check that reads the built pages. No model, no network.
import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { BLOCKS, companyFixMessage, DEFAULT_FORM_FIELDS, isCompanyBrief, siteSettings, writeCompanyContent } from "../src/company-content.js";
import { checkCompany, norm, readBuiltPages } from "../src/company-check.js";
import { createWorkspace } from "../src/workspace.js";
import { systemPrompt } from "../src/agent.js";
import { isStaticBrief } from "../src/kind.js";
import { checkPages, snapshotContent } from "../src/consulting-content.js";

const root = path.resolve(import.meta.dirname, "..");
const pack = path.join(root, "vertical-packs", "company");
const read = (...p: string[]) => readFile(path.join(pack, ...p), "utf8");
const pass = (name: string) => console.log(`PASS ${name}`);
const brief = JSON.parse(await read("brief.example.json")) as any;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);

// The example brief is a static company site, and every word of its content is in its source pages.
{
  assert.equal(isCompanyBrief(brief), true);
  assert.ok(isStaticBrief(brief), "a company site is static");
  const source = norm(brief.source.pages.map((p: { text: string }) => p.text).join("\n"));
  // The team label comes from the owner's onboarding inputs, not the source; everything else is copied from the source.
  const content = { ...brief.content, team: { ...brief.content.team, label: null } };
  for (const s of strings(content)) assert.ok(source.includes(norm(s)), `content not in the source: ${s}`);
  assert.deepEqual(brief.blocks.off, ["proof"], "no proof in the source: the proof block is off");
  pass("example brief: static, and its content is copied from its source");
}

// The specs name the same block ids as the code, and every spec file is there.
{
  const contract = await read("specs", "contract.md");
  for (const b of BLOCKS) assert.ok(contract.includes(`\`${b}\``), `contract.md names block ${b}`);
  for (const f of ["contract.md", "content.md", "look.md", "look.json", "stack.json", "requirements.json", "experience.json", "domain-model.json", "edges.json", "SPEC_GAPS.md"]) {
    await access(path.join(pack, "specs", f));
    if (f.endsWith(".json")) JSON.parse(await read("specs", f));
  }
  pass("specs: every file there, and the block ids match the code");
}

// look.json is the look's values and look.md its reasons: they must say the same thing, so neither can drift.
{
  const look = await read("specs", "look.md");
  const v = JSON.parse(await read("specs", "look.json"));
  const base = await readFile(path.join(root, "vertical-packs", "consulting", "specs", "look.md"), "utf8");
  assert.ok(look.includes(`at most **${v.frame.max} px** wide`), "look.md states the frame in look.json");
  assert.ok(look.includes(`side padding of ${v.frame.padPhone} px on a phone and ${v.frame.padDesktop} px`), "look.md states the frame padding in look.json");
  assert.ok(look.includes(`${v.section.desktop / 16}rem (${v.section.desktop} px) of padding`), "look.md states the section spacing in look.json");
  assert.ok(v.section.phone >= 64 && v.section.phone <= 96, "the phone section spacing is inside look.md's 4rem to 6rem (64 to 96 px)");
  assert.match(base, new RegExp(`Editorial[\\s\\S]*display ${v.fonts.display} \\(weight ${v.fonts.headingWeight}\\), headings ${v.fonts.headings} \\(weight ${v.fonts.headingWeight}\\), labels ${v.fonts.labels}, body ${v.fonts.body}`), "the fonts are the Editorial fonts in look-base");
  for (const [k, hex] of Object.entries(v.colors)) assert.match(String(hex), /^#[0-9A-F]{6}$/, `colors.${k} is a hex color`);
  assert.ok(look.includes("`specs/look.json`"), "look.md points to look.json for the values");
  // Each direction's fonts are the ones look-base gives it, and the default set is the default direction's.
  for (const [name, d] of Object.entries(v.directions as Record<string, { display: string; headings: string; labels: string; body: string; headingWeight: number }>)) {
    assert.match(base, new RegExp(`### ${name}[\\s\\S]*?display ${d.display} \\(weight ${d.headingWeight}\\), headings ${d.headings} \\(weight ${d.headingWeight}\\), labels ${d.labels}, body ${d.body}`), `${name}'s fonts are look-base's`);
    assert.ok(look.includes(`**${name}**`), `look.md names ${name}`);
  }
  assert.deepEqual({ display: v.fonts.display, headings: v.fonts.headings, labels: v.fonts.labels, body: v.fonts.body }, (({ display, headings, labels, body }) => ({ display, headings, labels, body }))(v.directions[v.defaultDirection]), "fonts is the default direction's set");
  pass("look.json and look.md agree: frame, padding, section spacing, the three directions' fonts and colors");
}

// Content is written word for word, with the review list beside it, and counts are reported without the words.
{
  const dir = await mkdtemp(path.join(os.tmpdir(), "company-content-"));
  const report = await writeCompanyContent(dir, brief);
  assert.deepEqual(JSON.parse(await readFile(path.join(dir, "content", "company.json"), "utf8")), brief.content);
  const review = JSON.parse(await readFile(path.join(dir, "content", "review.json"), "utf8"));
  assert.deepEqual(review.blocks_off, ["proof"]);
  assert.ok(review.not_found.includes("street address"));
  assert.match(report, /offerings 2/);
  assert.ok(!report.includes("Reading programmes"), "the report has counts, never the words");
  assert.ok(await snapshotContent(dir), "a company site's content is snapshotted, so a build can put it back");
  await assert.rejects(writeCompanyContent(dir, { ...brief, content: { ...brief.content, name: "" } }), /content\.name/);
  pass("content: written word for word, review list beside it, a missing name fails");
}

// content/site.json: the main button, the booking link and the form, written by code from the brief.
{
  const endpoint = "https://builder.appnomics.dev/api/contact/11111111-2222-3333-4444-555555555555";
  const fields = [{ name: "fullname", label: "Your Full Name", type: "text", required: true }, { name: "email", label: "Your Email", type: "email", required: true }];
  const withForm = { ...brief, onboarding: { ...brief.onboarding, visitor_goal: "book", booking_url: "https://calendly.com/x/intro", contact_form: true }, contact_form: { endpoint }, content: { ...brief.content, contact: { ...(brief.content as { contact: object }).contact, form: { fields, submit: "Send now", page: "/contact" } } } };
  const dir = await mkdtemp(path.join(os.tmpdir(), "company-site-"));
  await writeCompanyContent(dir, withForm);
  const site = JSON.parse(await readFile(path.join(dir, "content", "site.json"), "utf8"));
  assert.deepEqual(site, { visitor_goal: "book", booking_url: "https://calendly.com/x/intro", contact_form: { endpoint, fields, submit: "Send now" }, buttons: [] });
  // The owner's own buttons, labels word for word: a page or a way to get in touch, and nothing malformed.
  const owned = siteSettings({ ...withForm, onboarding: { ...withForm.onboarding, buttons: [{ label: "Browse Gallery", page: "/gallery" }, { label: "Contact Us", goal: "form" }, { label: "x".repeat(60), goal: "email" }] } });
  assert.deepEqual(owned.buttons, [{ label: "Browse Gallery", page: "/gallery" }, { label: "Contact Us", goal: "form" }]);
  const noForm = siteSettings({ ...withForm, contact_form: undefined, onboarding: { ...withForm.onboarding, buttons: [{ label: "Contact Us", goal: "form" }, { label: "Gallery", page: "gallery" }] } });
  assert.deepEqual(noForm.buttons, [{ label: "Contact Us", goal: "visit" }, { label: "Gallery", page: null }]);
  // The owner wants a form, the current site had none: Name, Email and Message.
  const plain = siteSettings({ ...withForm, content: brief.content });
  assert.deepEqual(plain.contact_form?.fields.map((f) => f.label), DEFAULT_FORM_FIELDS.map((f) => f.label));
  // No address from the Builder (a run from the command line): no form, a form main button goes to the contact page, and the review says so.
  const local = siteSettings({ ...withForm, onboarding: { ...withForm.onboarding, visitor_goal: "form" }, contact_form: undefined });
  assert.deepEqual([local.contact_form, local.visitor_goal], [null, "visit"]);
  assert.match(local.notes[0], /no address for it to post to/);
  assert.equal(siteSettings({ ...withForm, onboarding: { booking_url: "http://x.example" } }).booking_url, null, "only https booking links");
  pass("site.json: booking link and form from the brief, the current site's form fields, and no form without the Builder's address");
}

// A run gets the content and the consulting look rules; the agent is told the words are not its to write.
{
  const runs = await mkdtemp(path.join(os.tmpdir(), "company-runs-"));
  const ws = await createWorkspace({ prompt: "A company website for Larkfield", specsDir: path.join(pack, "specs"), brief, runsDir: runs, skipDb: true });
  await access(path.join(ws.appDir, "content", "company.json"));
  assert.equal(await readFile(path.join(ws.appDir, "specs", "look-base.md"), "utf8"), await readFile(path.join(root, "vertical-packs", "consulting", "specs", "look.md"), "utf8"));
  assert.equal(await readFile(path.join(ws.appDir, "specs", "taste.md"), "utf8"), await readFile(path.join(root, "vertical-packs", "consulting", "specs", "taste.md"), "utf8"));
  assert.ok(ws.contentReport);
  // Every run gets the shared footer credit rule, and the pack contract points to it.
  assert.equal(await readFile(path.join(ws.appDir, "specs", "credit.md"), "utf8"), await readFile(path.join(root, "vertical-packs", "credit.md"), "utf8"));
  for (const p of ["company", "consulting", "local-business", "product-showcase", "site", "store"]) assert.match(await readFile(path.join(root, "vertical-packs", p, "specs", "contract.md"), "utf8"), /specs\/credit\.md/, `${p} contract names the credit`);
  assert.match(await readFile(path.join(root, "vertical-packs", "local-business", "reference", "components", "Footer.tsx"), "utf8"), /data-credit data-microcopy>Powered by Appnomics</);
  const sys = systemPrompt({ staticSite: true, contentFiles: "company" });
  assert.match(sys, /content\/company\.json/);
  assert.match(sys, /data-microcopy/);
  assert.ok(!sys.includes("Markdown files with front matter"), "the company prompt does not describe the consulting files");
  assert.match(systemPrompt({ staticSite: true, contentFiles: true }), /Markdown files with front matter/, "consulting keeps its own line");
  assert.match(companyFixMessage(["/: not in the source"]), /not in the source/);
  pass("workspace: content and the consulting look rules are in the run; the prompt says the words are the company's");
}

{
  // The owner's pictures, downloaded by the Builder, are in the site's public/ before the agent starts.
  const runs = await mkdtemp(path.join(os.tmpdir(), "company-runs-"));
  const pub = await mkdtemp(path.join(os.tmpdir(), "company-public-"));
  await mkdir(path.join(pub, "site"), { recursive: true });
  await writeFile(path.join(pub, "site", "picture-01.webp"), "webp bytes");
  const ws = await createWorkspace({ prompt: "A company website for Larkfield", specsDir: path.join(pack, "specs"), brief, runsDir: runs, skipDb: true, publicDir: pub });
  assert.equal(await readFile(path.join(ws.appDir, "public", "site", "picture-01.webp"), "utf8"), "webp bytes");
  assert.match(await read("specs", "content.md"), /Put each picture on that page, with the section of that heading/);
  pass("workspace: the owner's pictures are copied into public/ and content.md says where they go");
  const content = await read("specs", "content.md");
  assert.match(content, /never `object-fit: cover`/, "pictures from the site are shown whole");
  assert.match(await read("specs", "contract.md"), /Give each section its own `id` too/, "sections have ids, so a change can be previewed");
  assert.match(await readFile(path.join(root, "src", "cli.ts"), "utf8"), /if that section has no id, give it a short unique one as part of this change/);
  pass("pack: pictures shown whole, every section has an id, and a change adds one when it is missing");
}

// ---- the company check ----
const c = brief.content;
const page = (body: string, head = "") => `<!DOCTYPE html><html lang="en"><head><title>Larkfield</title>${head}<script>self.__next_f.push(["invented words in a script are not visible"])</script></head><body>${body}</body></html>`;
const good = page(`
  <header data-microcopy><a href="/">${c.name}</a><nav><a href="/about">About</a><a href="/contact">Contact</a></nav><a href="mailto:hello@larkfield.example">Email us</a></header>
  <main>
    <section data-block="intro"><p>${c.intro.kicker}</p><h1>${c.intro.heading}</h1><p>${c.intro.text[0]}</p></section>
    <section data-block="offerings"><h2>${c.offerings.heading}</h2><ul>${c.offerings.items.map((i: { name: string; text: string[] }) => `<li><h3>${i.name}</h3><p>${i.text[0]}</p></li>`).join("")}</ul></section>
    <section data-block="team"><p data-microcopy>${c.team.label}</p><h3>${c.team.people[0].name}</h3><p>${c.team.people[0].bio[0]}</p></section>
    <section data-block="careers"><h2>${c.careers.heading}</h2><p>${c.careers.text[0]} <a data-microcopy href="mailto:hello@larkfield.example">Send us a note</a></p></section>
    <section data-block="contact"><table><tr><td data-microcopy>Hours</td><td>${c.contact.hours[0]}</td></tr></table><p>${c.contact.email}</p></section>
  </main>
  <footer><p data-microcopy>© ${new Date().getFullYear()} ${c.legal_name}</p><p><a href="https://appnomics.dev" target="_blank" rel="noopener" data-credit data-microcopy>Powered by Appnomics</a></p></footer>`, `<meta name="description" content="${c.intro.text[0]}">`);
const check = (html: string, b = brief, creditRule = true) => checkCompany({ pages: [{ path: "/", html }], brief: b, year: new Date().getFullYear(), creditRule });

{
  const r = check(good);
  assert.deepEqual(r.problems, []);
  assert.ok(r.ok && r.sentences >= 8 && r.microcopy >= 6, JSON.stringify(r));
  pass("check: a page built only from the content and marked microcopy passes");
}
{
  // The Powered by Appnomics credit (vertical-packs/credit.md): on every page as written, and off only when the brief says so.
  const without = good.replace(/<p><a href="https:\/\/appnomics\.dev"[^]*?<\/a><\/p>/, "");
  assert.notEqual(without, good);
  assert.ok(check(without).problems.some((p) => /footer credit is missing/.test(p)), "a page with no credit fails");
  assert.ok(check(good.replace(">Powered by Appnomics<", ">Powered by Appnomics, built in California<")).problems.some((p) => /footer credit/.test(p)), "extra words in the credit fail");
  assert.ok(check(without, { ...brief, credit: false }).ok, "the credit turned off: none is needed");
  assert.ok(check(without, brief, false).ok, "a site built before the credit rule is not asked for it (its changes still deploy)");
  assert.ok(check(good, brief, false).ok, "a site built before the rule may add the credit later (Whitecube)");
  assert.ok(check(good.replace(">Powered by Appnomics<", ">Made by Appnomics<"), brief, false).problems.some((p) => /not as written/.test(p)), "added later, it must still be as written");
  assert.ok(check(good, { ...brief, credit: false }).problems.some((p) => /brief turns it off/.test(p)));
  pass("check: the footer credit is on every page as written, unless the brief turns it off");
}
{
  const r = check(good.replace("</main>", `<section data-block="story"><p>Trusted by over 200 schools across the region.</p></section></main>`));
  assert.ok(!r.ok);
  assert.ok(r.problems.some((p) => /not in the source/.test(p)), "an invented sentence fails");
  assert.ok(r.problems.some((p) => /number 200/.test(p)), "an invented number fails");
  pass("check: an invented claim and an invented number fail");
}
{
  const joined = `${c.offerings.items[0].name} and ${c.offerings.items[1].name.toLowerCase()} for primary schools.`;
  assert.ok(!check(good.replace("</main>", `<p>${joined}</p></main>`)).ok, "facts joined into a new sentence fail");
  assert.ok(!check(good.replace(c.intro.text[0], "We write reading programmes teachers love.")).ok, "a reworded sentence fails");
  pass("check: joined facts and reworded text fail");
}
{
  assert.ok(check(good.replace("</main>", `<section data-block="proof"><h2 data-microcopy>Results</h2></section></main>`)).problems.some((p) => /block "proof" is off/.test(p)));
  assert.ok(check(good.replace("</main>", `<p data-microcopy>Sample</p></main>`)).problems.some((p) => /Sample/.test(p)));
  assert.ok(check(good.replace("</main>", `<div data-sample>x</div></main>`)).problems.some((p) => /sample/.test(p)));
  assert.ok(check(good.replace("</main>", `<img src="/team.jpg" alt=""></main>`)).problems.some((p) => /image/.test(p)));
  pass("check: an off block, a Sample label and an image the content does not allow fail");
}
{
  // The owner's own photo, listed in the content, may appear directly or through Next's image route; any other image may not.
  const withPhoto = { ...brief, content: { ...brief.content, images: [{ src: "https://old.example/ada.jpg", file: "/team/ada.jpg", role: "portrait", use: true, alt: "Ada Larkfield" }, { src: "https://old.example/stock.jpg", file: "/stock.jpg", role: "picture", use: false }] } };
  assert.ok(check(good.replace("</main>", `<img src="/team/ada.jpg" alt="Ada Larkfield"></main>`), withPhoto).ok);
  assert.ok(check(good.replace("</main>", `<img src="/_next/image?url=%2Fteam%2Fada.jpg&amp;w=256&amp;q=75" alt="Ada Larkfield"></main>`), withPhoto).ok);
  assert.ok(!check(good.replace("</main>", `<img src="/stock.jpg" alt=""></main>`), withPhoto).ok, "an image with use false is refused");
  assert.ok(!check(good.replace("</main>", `<img src="/team/someone.jpg" alt=""></main>`), withPhoto).ok, "an image not in the content is refused");
  // A picture the owner attached in Scout (public/art) is theirs, so it is allowed.
  const att = (html: string) => checkCompany({ pages: [{ path: "/", html }], brief, year: new Date().getFullYear(), creditRule: true, attached: ["/art/0f8e7a1c-1111-4222-8333-944455556666.webp"] });
  assert.ok(att(good.replace("</main>", `<img src="/art/0f8e7a1c-1111-4222-8333-944455556666.webp" alt="Logo"></main>`)).ok, "an attached picture is allowed");
  assert.ok(!att(good.replace("</main>", `<img src="/art/someone-else.webp" alt=""></main>`)).ok, "only the attached files themselves");
  pass("check: only the owner's listed images appear, directly or through the image route");
  // A stray space before punctuation fixed by the owner ("Get Started !" to "Get Started!") is the same words.
  assert.equal(norm("Let’s Get Started !"), norm("Let's Get Started!"));
  assert.notEqual(norm("Get Started!"), norm("Get Started now!"));
  pass("check: a space before punctuation is not a different sentence");
}
{
  assert.ok(check(good.replace(">Email us<", ">Email us today and we will reply within one working day<")).problems.some((p) => /microcopy longer/.test(p)));
  assert.ok(check(good.replace("Email us", "Call 0800 123")).problems.some((p) => /number 0800/.test(p)), "digits in microcopy fail");
  assert.ok(check(good.replace(`content="${c.intro.text[0]}"`, `content="The leading reading company."`)).problems.some((p) => /not in the source/.test(p)), "the page description is checked");
  assert.ok(check(good.replace(c.legal_name, `${c.legal_name} since 1998`)).problems.some((p) => /1998/.test(p)));
  pass("check: long microcopy, digits, an invented description and a made-up year fail");
}
{
  // A fix listed in the brief is allowed text: the corrected wording.
  const fixed = { ...brief, fixes: [{ where: "intro", from: "todays", to: "We write reading programmes for today's teachers." }] };
  assert.ok(check(good.replace(c.intro.text[0], "We write reading programmes for today's teachers."), fixed).ok);
  // Curly quotes and dashes count as the same text.
  assert.ok(check(good.replace(c.contact.hours[0], "Monday – Friday: 9am – 5pm")).ok);
  pass("check: listed fixes are allowed, and curly quotes and dashes match");
}

// The built pages are read from .next/server/app, as site paths.
{
  const dir = await mkdtemp(path.join(os.tmpdir(), "company-built-"));
  const app = path.join(dir, ".next", "server", "app");
  await mkdir(path.join(app, "about"), { recursive: true });
  await writeFile(path.join(app, "index.html"), "<p>home</p>");
  await writeFile(path.join(app, "contact.html"), "<p>c</p>");
  await writeFile(path.join(app, "_not-found.html"), "<p>nf</p>");
  await writeFile(path.join(app, "about", "index.html"), "<p>a</p>");
  await writeFile(path.join(app, "_global-error.html"), "<p>This page couldn’t load</p>");
  assert.deepEqual((await readBuiltPages(dir)).map((p) => p.path).sort(), ["/", "/_not-found", "/about", "/contact"], "the framework's own error page is not checked; the app's 404 is");
  pass("check: built pages are read as site paths, without the framework's error page");
}

// After a deploy every built page of a company site must answer, not only the home page; the 404 page is not asked for.
{
  const dir = await mkdtemp(path.join(os.tmpdir(), "company-live-"));
  const app = path.join(dir, ".next", "server", "app");
  await mkdir(app, { recursive: true });
  await mkdir(path.join(dir, "specs"), { recursive: true });
  await writeFile(path.join(dir, "specs", "brief.json"), JSON.stringify(brief));
  for (const f of ["index.html", "about.html", "contact.html", "_not-found.html", "_global-error.html"]) await writeFile(path.join(app, f), "<p>x</p>");
  const asked: string[] = [];
  const fake = (async (u: string) => { asked.push(new URL(u).pathname); return new Response("", { status: u.endsWith("/contact") ? 500 : 200 }); }) as unknown as typeof fetch;
  const r = await checkPages("https://site.example", dir, fake);
  assert.deepEqual(asked.sort(), ["/", "/about", "/contact"]);
  assert.deepEqual(r, { checked: 3, failed: ["/contact (500)"] });
  pass("deploy: every built page of a company site is asked for after the deploy");
}

