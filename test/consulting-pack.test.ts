// The consulting pack: direction.json must say what specs/look.md says, and the v1 rules (light only, flat, no table of contents) stay written down.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

const pack = path.resolve(import.meta.dirname, "..", "vertical-packs", "consulting");
const read = (...p: string[]) => readFile(path.join(pack, ...p), "utf8");
const pass = (name: string) => console.log(`PASS ${name}`);

const look = await read("specs", "look.md");
const direction = JSON.parse(await read("direction.json")) as {
  mode: string; flat: boolean; tableOfContents: boolean; heroKinds: string[];
  directions: { name: string; heading: string; headingWeight: number; body: string; labelFont: string | null; accentBlock: boolean; motif: string | null; resultsLead: boolean }[];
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

// Each direction's fonts, accent block, motif and results-lead rule match its section in look.md.
{
  for (const d of direction.directions) {
    const s = section(d.name);
    const type = /\*\*Type:\*\*([^\n]*)/.exec(s)?.[1] ?? "";
    assert.ok(type.includes(`${d.heading}`), `${d.name}: heading font ${d.heading} in look.md`);
    assert.ok(type.includes(`weight ${d.headingWeight}`), `${d.name}: heading weight ${d.headingWeight}`);
    assert.ok(type.includes(d.body), `${d.name}: body font ${d.body}`);
    if (d.labelFont) assert.ok(type.includes(d.labelFont), `${d.name}: label font ${d.labelFont}`);
    assert.equal(/solid accent block is allowed/i.test(s), d.accentBlock, `${d.name}: accent block`);
    assert.equal(/square motif/i.test(s), d.motif === "square", `${d.name}: square motif`);
    assert.equal(/results lead/i.test(s), d.resultsLead, `${d.name}: results lead`);
  }
  pass("each direction's fonts, accent block, motif and results rule match look.md");
}

// The v1 rules for every direction.
{
  assert.equal(direction.mode, "light");
  assert.ok(/\*\*Light only\.\*\*/.test(look), "look.md says light only");
  assert.equal(direction.flat, true);
  assert.ok(/\*\*Flat\.\*\* No gradients and no shadows/.test(look), "look.md says flat");
  assert.equal(direction.tableOfContents, false);
  assert.ok(/No table of contents in this version/.test(look), "look.md says no table of contents");
  assert.deepEqual(direction.heroKinds, ["portrait", "type-only"]);
  assert.ok(/\*\*Portrait\*\*/.test(look) && /\*\*Type only\*\*/.test(look), "look.md describes both hero kinds");
  pass("light only, flat, no table of contents and the two hero kinds are in both files");
}
