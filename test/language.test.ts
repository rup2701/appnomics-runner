// The packs are written in American English, so the build agent copies American spelling (UX_PRINCIPLES, Language).
// Company example content copied from a site keeps its own spelling, so brief.example.json files are not checked.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

// "centred" is a stored value (direction.heroLayout, in saved briefs and built sites), kept as written; the prose says centered.
const STORED = /"centred"|\*\*centred\*\*|\/\/ centred, or split|heroLayout !== "centred"|"centred" \| "split"/g;
const BRITISH = /\b(colours?|coloured|centre[sd]?|centring|labelled|labelling|grey(ed|s|ish)?|behaviours?|memorise|recognis(e|es|ed)|organis(e|es|ed|ing|ation|ations)|analys(e|ed)|licence|fulfil|catalogue|favourites?|optimis(e|ed)|prioritise|customis(e|ed)|summaris(e|ed))\b/i;

async function files(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules") out.push(...(await files(p))); }
    else if (/\.(md|json|ts|tsx)$/.test(e.name) && e.name !== "brief.example.json") out.push(p);
  }
  return out;
}

const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const found: string[] = [];
for (const f of [...(await files(path.join(root, "vertical-packs"))), ...(await files(path.join(root, "src")))]) {
  (await readFile(f, "utf8")).split("\n").forEach((line, i) => {
    const m = line.replace(STORED, "").match(BRITISH);
    if (m) found.push(`${path.relative(root, f)}:${i + 1} ${m[0]}`);
  });
}
assert.deepEqual(found, [], `British spellings in the packs or prompts:\n${found.join("\n")}`);
console.log("PASS the packs and prompts use American spelling");
