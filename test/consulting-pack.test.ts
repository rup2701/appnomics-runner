// The consulting pack: direction.json must say what specs/look.md says, the owner's choices come before the defaults, and the v1 limits stay written down.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

const pack = path.resolve(import.meta.dirname, "..", "vertical-packs", "consulting");
const read = (...p: string[]) => readFile(path.join(pack, ...p), "utf8");
const pass = (name: string) => console.log(`PASS ${name}`);

type Role = "display" | "headings" | "labels" | "body";
const look = await read("specs", "look.md");
const direction = JSON.parse(await read("direction.json")) as {
  mode: string; notInThisVersion: string[]; defaultFont: string; fontRoles: Role[]; maxFamilies: number;
  fontLibrary: { name: string; source: string }[];
  colorPairing: { accentMinContrast: number; pairs: { name: string; degrees: number[]; within: number }[] };
  heroKinds: string[];
  frame: { maxWidth: number; paddingPhone: number; paddingWide: number; wideFrom: number; textMeasureChars: number };
  headerLayouts: string[]; buttonStyles: string[]; maxFlair: number; flairMinPlaces: number;
  flairLibrary: { id: string; name: string; minPx?: number; letterSpacingEm?: number; weight?: number }[];
  directions: {
    name: string; fonts: Record<Role, string>; header: string; buttons: string; defaultAccent: string | null; flair: string[];
    headingWeight: number; flat: boolean; accentBlock: boolean; resultsLead: boolean;
  }[];
};

/** The text of one direction's section in look.md, from its ### heading to the next heading of level 2 or 3. */
function section(name: string): string {
  const m = new RegExp(`^### ${name}\\n([\\s\\S]*?)(?=^##+ )`, "m").exec(look + "\n## end");
  assert.ok(m, `look.md has a section for ${name}`);
  return m[1];
}

// The same three directions, in the same order, in both files.
{
  const inLook = [...look.matchAll(/^### (\w+)\n/gm)].map((m) => m[1]);
  assert.deepEqual(direction.directions.map((d) => d.name), inLook);
  assert.deepEqual(inLook, ["Editorial", "Precise", "Ledger"]);
  pass("direction.json and look.md list the same three directions");
}

// Each direction's fonts by role, heading weight, accent block, motif and results-lead rule match its section in look.md.
{
  for (const d of direction.directions) {
    const s = section(d.name);
    const line = /\*\*Fonts:\*\*([^\n]*)/.exec(s)?.[1] ?? "";
    const inLook = Object.fromEntries(direction.fontRoles.map((r) => [r, new RegExp(`${r} ([A-Z][\\w ]*?)(?: \\(|,|\\.)`).exec(line)?.[1]]));
    assert.deepEqual(inLook, d.fonts, `${d.name}: fonts by role`);
    assert.ok(line.includes(`weight ${d.headingWeight}`), `${d.name}: heading weight ${d.headingWeight}`);
    assert.equal(new Set(Object.values(d.fonts)).size <= direction.maxFamilies, true, `${d.name}: at most ${direction.maxFamilies} families`);
    for (const f of Object.values(d.fonts)) assert.ok(direction.fontLibrary.some((x) => x.name === f), `${d.name}: ${f} is in the library`);
    assert.equal(/solid accent block is allowed/i.test(s), d.accentBlock, `${d.name}: accent block`);
    assert.equal(/square motif/i.test(s), d.flair.includes("square-motif"), `${d.name}: square motif`);
    assert.equal(/results lead/i.test(s), d.resultsLead, `${d.name}: results lead`);
    assert.equal(d.flat, true, `${d.name}: flat by default`);
  }
  pass("each direction's fonts by role and rules match look.md, from the library");
}

// The page frame, header layouts, button styles and default accents in look.md are the ones in direction.json.
{
  const f = direction.frame;
  assert.ok(look.includes(`at most ${f.maxWidth} px wide and centered, with side padding of ${f.paddingPhone} px on a phone and ${f.paddingWide} px from ${f.wideFrom} px wide`), "look.md states the frame");
  assert.ok(look.includes(`at most about ${f.textMeasureChars} characters a line`), "look.md states the text width");
  assert.equal(/1200 ?px/.test(look), false, "the old 1200 px frame is gone");
  const cap = (w: string) => w[0].toUpperCase() + w.slice(1);
  for (const l of direction.headerLayouts) assert.ok(look.includes(`**${cap(l)}**:`), `look.md describes the ${l} header`);
  for (const b of direction.buttonStyles) assert.ok(look.includes(`**${cap(b)}**:`), `look.md describes ${b} buttons`);
  assert.ok(/2 px solid border and text in the main text color, in normal case/.test(look), "outline buttons: 2 px border, text color, normal case");
  for (const d of direction.directions) {
    const s = section(d.name);
    assert.ok(s.includes(`header ${cap(d.header)}, buttons ${cap(d.buttons)}`), `${d.name}: header and buttons`);
    if (d.defaultAccent) assert.ok(s.includes(`Default accent deep green \`${d.defaultAccent}\``), `${d.name}: default accent`);
    else assert.ok(s.includes("No default accent"), `${d.name}: no default accent`);
  }
  // White text on a default accent meets 4.5:1, so buttons and the accent block can use it.
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  for (const d of direction.directions) if (d.defaultAccent) assert.ok(1.05 / (lum(d.defaultAccent) + 0.05) >= 4.5, `${d.name}: white on ${d.defaultAccent} is at least 4.5:1`);
  pass("frame, header layouts, button styles and default accents match look.md");
}

// Flair: one or two pieces, each from the library and each in at least three places; the library in look.md is the one in direction.json.
{
  const flair = /^## Flair\n([\s\S]*?)(?=^## )/m.exec(look)?.[1] ?? "";
  assert.ok(flair, "look.md has a Flair section");
  assert.ok(/one or two flair pieces, never more/.test(flair) && direction.maxFlair === 2);
  assert.ok(/at least three places/.test(flair) && direction.flairMinPlaces === 3);
  assert.ok(/tried on a real build and approved before it was added/.test(flair), "only approved pieces enter the library");
  assert.deepEqual([...flair.matchAll(/^- \*\*([^*]+):\*\*/gm)].map((m) => m[1]), direction.flairLibrary.map((x) => x.name));
  const labels = direction.flairLibrary.find((x) => x.id === "uppercase-labels")!;
  assert.ok(flair.includes(`at least ${labels.minPx} px, weight ${labels.weight}, letter spacing about ${labels.letterSpacingEm}em`));
  assert.ok(/text-transform: uppercase/.test(flair) && /normal case in the page/.test(flair), "capitals come from CSS, not the words");
  for (const d of direction.directions) {
    assert.ok(d.flair.length <= direction.maxFlair, `${d.name}: at most ${direction.maxFlair} flair pieces`);
    for (const id of d.flair) assert.ok(direction.flairLibrary.some((x) => x.id === id), `${d.name}: ${id} is in the library`);
  }
  assert.ok(/Each flair piece appears in at least three places/.test(look), "a check for flair");
  pass("flair is one or two pieces from the library, each in at least three places");
}

// Fonts: Inter is the default, and the library in look.md is the library in direction.json.
{
  assert.equal(direction.defaultFont, "Inter");
  assert.ok(/\*\*Inter is the default\*\*/.test(look), "look.md says Inter is the default");
  const lib = /The font library: ([^.]+)\./.exec(look)?.[1].split(", ").map((s) => s.trim());
  assert.deepEqual(lib, direction.fontLibrary.map((f) => f.name));
  assert.equal(direction.fontLibrary.find((f) => f.name === "Satoshi")?.source, "fontshare");
  assert.ok(/at most three families/i.test(look) && direction.maxFamilies === 3);
  pass("Inter is the default and the font library is the same in both files");
}

// The owner's choices come first: never rejected, adjusted only for the Always rules, and the adjustment is said.
{
  assert.ok(/they win over the direction's defaults/.test(look));
  assert.ok(/\*\*Never reject a choice\.\*\*/.test(look));
  assert.ok(/Owner choices adjusted/.test(look) && /Asked for, not in this version/.test(look));
  assert.ok(/Every owner choice in the brief's `look.owner_choices` is on the site/.test(look), "a check that owner choices are applied");
  pass("owner choices win over defaults, and adjustments are said and logged");
}

// Color pairing: the numbers in look.md are the numbers in direction.json.
{
  assert.equal(direction.colorPairing.accentMinContrast, 3);
  const want: Record<string, string> = {
    analogous: "analogous \\(within 30 degrees of hue\\)",
    complementary: "complementary \\(180 degrees, plus or minus 15\\)",
    "split complementary": "split complementary \\(150 or 210, plus or minus 15\\)",
    triadic: "triadic \\(120 or 240, plus or minus 15\\)",
  };
  assert.deepEqual(direction.colorPairing.pairs.map((p) => p.name), Object.keys(want));
  for (const p of direction.colorPairing.pairs) assert.ok(new RegExp(want[p.name]).test(look), `look.md states ${p.name}`);
  pass("color pairing rules match");
}

// The v1 limits are limits of this version, not rules: light only, no table of contents.
{
  assert.equal(direction.mode, "light");
  assert.deepEqual(direction.notInThisVersion, ["dark mode", "table of contents"]);
  assert.ok(/dark mode and a table of contents on articles are not built yet/.test(look));
  assert.deepEqual(direction.heroKinds, ["portrait", "type-only"]);
  assert.ok(/\*\*Portrait\*\*/.test(look) && /\*\*Type only\*\*/.test(look), "look.md describes both hero kinds");
  pass("light only and no table of contents are written as not in this version, and both hero kinds are described");
}

// The pack's spec files: every JSON file parses, and the pages in the contract, experience.json and the brief are the same.
{
  for (const f of ["specs/stack.json", "specs/requirements.json", "specs/edges.json", "specs/experience.json", "specs/domain-model.json", "brief.example.json"]) JSON.parse(await read(...f.split("/")));
  const contract = await read("specs", "contract.md");
  const inContract = [...contract.matchAll(/^\| (Home|Work|Case study|Playbook|Writing|Post|Plans|Contact) \| `([^`]+)`/gm)].map((m) => m[2]);
  const experience = JSON.parse(await read("specs", "experience.json")) as { pages: { path: string }[] };
  assert.deepEqual(experience.pages.map((p) => p.path).filter((p) => p.startsWith("/")), inContract);
  const brief = JSON.parse(await read("brief.example.json")) as { site: { kind: string }; pages: Record<string, boolean> };
  assert.equal(brief.site.kind, "consulting");
  assert.deepEqual(Object.keys(brief.pages), ["home", "work", "playbook", "writing", "plans", "contact"]);
  pass("the spec files parse, and the pages agree across the contract, experience.json and the brief");
}

// The brief's owner choices name a known part, and its fonts are in the library or say why not.
{
  const brief = JSON.parse(await read("brief.example.json")) as { samples: string; look: { direction: string; owner_choices: { part: string; value: string; owner_words: string }[]; owner_choice_parts: string[] } };
  assert.ok(direction.directions.some((d) => d.name === brief.look.direction), "the brief's direction is one of the three");
  for (const c of brief.look.owner_choices) {
    assert.ok(brief.look.owner_choice_parts.includes(c.part), `${c.part} is a known part`);
    assert.ok(c.owner_words.trim().length > 0, `${c.part} keeps the owner's words`);
    if (c.part.startsWith("fonts.")) {
      assert.ok(direction.fontRoles.includes(c.part.slice(6) as Role), `${c.part} is a font role`);
      assert.ok(direction.fontLibrary.some((f) => f.name === c.value), `${c.value} is in the font library`);
    }
    if (c.part === "buttons") assert.ok(direction.buttonStyles.includes(c.value), `${c.value} is a button style`);
    if (c.part === "header") assert.ok(direction.headerLayouts.includes(c.value), `${c.value} is a header layout`);
  }
  await read("samples", `${brief.samples}.md`);
  pass("the brief's owner choices are known parts with the owner's words, and its samples file exists");
}

// The template, the filled example and the samples have the same parts in the same order.
{
  const parts = (t: string) => [...t.matchAll(/^# (\w+)$/gm)].map((m) => m[1]);
  const template = await read("content", "template.md");
  const want = ["Site", "Home", "Work", "Playbook", "Writing", "Plans", "Contact"];
  assert.deepEqual(parts(template), want);
  assert.deepEqual(parts(await read("content", "example.md")), want);
  assert.deepEqual(parts(await read("samples", "cto.md")), want);
  pass("template, example and CTO samples have the same parts in order");
}

// Samples never read as real: no figures, no named clients, no quotes, every case study marked as a sample client.
{
  const samples = (await read("samples", "cto.md")).replace(/<!--[\s\S]*?-->/g, "");
  assert.equal(/\d/.test(samples), false, "no figures in the samples");
  assert.equal(/^Name the client: yes/im.test(samples), false, "no named clients in the samples");
  assert.equal(/"[^"]+"/.test(samples), false, "no quotes in the samples");
  assert.equal(/^### What the client said/m.test(samples), false, "no client quote sections in the samples");
  for (const m of samples.matchAll(/^Client described: (.*)$/gm)) assert.match(m[1], /^A sample client/, "each sample client is described as a sample");
  for (const m of samples.matchAll(/^Price: (.*)$/gm)) assert.equal(m[1].trim(), "", "sample plans have no price (On request)");
  pass("CTO samples have no figures, named clients, quotes or prices");
}
