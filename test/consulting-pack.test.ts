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
  directions: { name: string; fonts: Record<Role, string>; headingWeight: number; flat: boolean; accentBlock: boolean; motif: string | null; resultsLead: boolean }[];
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
    assert.equal(/square motif/i.test(s), d.motif === "square", `${d.name}: square motif`);
    assert.equal(/results lead/i.test(s), d.resultsLead, `${d.name}: results lead`);
    assert.equal(d.flat, true, `${d.name}: flat by default`);
  }
  pass("each direction's fonts by role and rules match look.md, from the library");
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
