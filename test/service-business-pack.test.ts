// The service business pack so far: the interview guide and the example briefs say the same thing, and the examples keep the pack's own honesty rules.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, type Dirent } from "node:fs";

const dir = new URL("../vertical-packs/service-business/", import.meta.url);
const guide = readFileSync(new URL("interview.md", dir), "utf8");
const targets = [...guide.matchAll(/→ (.+)$/gm)].flatMap((m) => [...m[1].matchAll(/`([a-z_.]+)(?:\[\])?`/g)].map((x) => x[1]));
assert.ok(targets.length >= 12, "the guide names where its answers go");

type Way = { id: string; kind: string; called: { one: string; many: string }; fields: { key: string }[]; confirm_note: string; steps: string[] };
const steps: string[] = [];
for (const file of ["brief.example.json", "brief.example.cooking.json"]) {
  assert.ok(guide.includes(file), `the guide names ${file}`);
  const brief = JSON.parse(readFileSync(new URL(file, dir), "utf8"));
  const ways: Way[] = brief.intake;

  // Every place the guide says an answer goes exists in the brief.
  for (const t of targets) assert.notEqual(t.split(".").reduce((o, k) => o?.[k], brief), undefined, `${file} has no ${t}`);

  // Buttons, links and ways to get in touch lead to a block that exists.
  const blocks = brief.blocks.map((b: { type: string }) => b.type);
  const hero = brief.blocks.find((b: { type: string }) => b.type === "hero");
  for (const t of [...brief.nav.map((n: { target: string }) => n.target), hero.cta.target, ...ways.map((w) => w.id)]) assert.ok(blocks.includes(t), `${file}: no block ${t}`);

  // Each way in has its own word and steps, reaches the customer, and shows up in the owner area.
  for (const w of ways) {
    assert.ok(w.steps.length >= 2 && w.steps.length <= 5, `${file}: ${w.id} has two to five steps`);
    assert.ok(w.fields.some((f) => f.key === "email" || f.key === "phone"), `${file}: ${w.id} can be answered`);
    assert.ok(w.confirm_note, `${file}: ${w.id} says what is not settled yet`);
    assert.doesNotMatch(w.confirm_note, /not set yet|no prices? yet/i, `${file}: ${w.id} stops being true when the owner adds a price`);
    const area = brief.owner.areas.find((a: string) => a.startsWith(`${w.called.many}:`));
    assert.ok(area, `${file}: the owner area has no ${w.called.many}`);
    for (const s of w.steps) assert.ok(area.includes(s), `${file}: ${w.called.many} has no step ${s}`);
  }
  steps.push(ways[0].steps.join());
  assert.ok(brief.contact.notify_email, "someone hears about each new one");

  // A waitlist is only there when it was chosen, and nothing talks about testing an idea.
  const text = JSON.stringify(brief);
  assert.equal(brief.site.kind, "service-business");
  assert.doesNotMatch(text, /hypothesis|early access|validate/i);
  if (!ways.some((w) => w.kind === "waitlist")) assert.doesNotMatch(text, /waitlist/i);

  // The site speaks as the owner: never the owner's name as if they were someone else.
  assert.ok(["I", "we"].includes(brief.site.voice), `${file}: no voice`);
  for (const w of brief.intake) assert.doesNotMatch(`${w.confirm_note} ${w.success_message}`, /\b(Jackie|Nadia) /, `${file}: ${w.id} talks about the owner`);

  // A missing price, hours or phone is a gap the owner is told about, never a made-up value.
  const todo = brief.still_to_add.join(" ").toLowerCase();
  if (brief.services.some((s: { price: unknown }) => s.price === null)) assert.match(todo, /price/);
  if (brief.hours === null) assert.match(todo, /hours/);
  if (brief.contact.phone === null) assert.match(todo, /phone/);
  assert.equal(brief.area.address, null, "the examples never show a home address");
}
assert.notEqual(steps[0], steps[1], "different businesses get different steps");

// The ready-made parts: nothing private, the versions that build, and Jackie only where a file says it is an example.
const ref = new URL("reference/", dir);
const files = (readdirSync(ref, { recursive: true, withFileTypes: true }) as Dirent[]).filter((f) => f.isFile()).map((f) => `${f.parentPath ?? f.path}/${f.name}`);
assert.ok(files.length > 40, "the owner area is there");
for (const f of files) {
  assert.ok(!/\/(\.env|node_modules\/.*|\.next\/.*|\.uploads\/.*)$/.test(f), `${f} must not be in the pack`);
  if (!/(README\.md|brief-data\.ts|business-data\.ts|site\.spec\.ts)$/.test(f)) assert.doesNotMatch(readFileSync(f, "utf8"), /jackie|oakland|\bdogs?\b/i, `${f} is about one business`);
}
// The business area: its pages are there, nothing in it is presented as research we did not do, and samples have no made-up prices.
const read = (p: string) => readFileSync(new URL(p, ref), "utf8");
for (const p of ["requests", "coming-up", "customers", "customers/[id]", "business", "business/brief", "business/research"]) assert.ok(files.some((f) => f.endsWith(`/(owner)/${p}/page.tsx`)), `no ${p} page`);
assert.match(read("src/seed/research-data.ts"), /RESEARCH = null as/, "the pack ships without research");
assert.match(read("src/seed/business-data.ts"), /approved: null/, "the example gives no approval date");
assert.doesNotMatch(read("src/seed/brief-data.ts"), /price: "/, "the example brief gives no price");
for (const t of ["visits", "customers", "business"]) assert.match(read("scripts/reset.ts"), new RegExp(`\\b${t}\\b`), `the reset forgets ${t}`);
const pkg = JSON.parse(readFileSync(new URL("package.json", ref), "utf8"));
for (const k of ["tailwindcss", "@tailwindcss/postcss"]) assert.equal(pkg.devDependencies[k], "4.1.18", `${k} is held at the version that builds`);
for (const s of ["db:migrate", "db:seed", "hash-password", "owner-login"]) assert.ok(pkg.scripts[s], `no ${s} script`);
console.log("PASS service-business-pack");
