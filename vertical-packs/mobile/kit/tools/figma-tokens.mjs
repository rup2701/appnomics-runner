#!/usr/bin/env node
/**
 * Turns the Figma variables of an approved design into the objects in src/theme.ts.
 *
 * Input: a JSON file of variable name to value, the shape Figma's get_variable_defs returns, for example
 *   { "color/bg": "#F4F1EA", "color/sage-soft": "#DCE5DF", "space/16": 16, "radius/card": "20" }
 * Names are grouped by their first part (color, space, radius) and the last part becomes the key in camel case
 * (sage-soft becomes sageSoft; a space name that is only a number becomes s16). Anything else is listed as
 * "other" for a person to place.
 *
 * Usage: node tools/figma-tokens.mjs variables.json      prints the objects; paste them into src/theme.ts
 * Code chooses: this script maps names and checks values. Nothing is guessed: a color that is not a hex value, or
 * a size that is not a number, stops the script with the name that failed.
 */
import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node tools/figma-tokens.mjs variables.json");
  process.exit(1);
}

const vars = JSON.parse(readFileSync(file, "utf8"));
const groups = { colors: {}, space: {}, radius: {}, other: {} };
const GROUP = { color: "colors", colors: "colors", colour: "colors", space: "space", spacing: "space", radius: "radius", radii: "radius" };

function camel(s) {
  return s.replace(/[^a-zA-Z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : "")).replace(/^[A-Z]/, (c) => c.toLowerCase());
}

const problems = [];
for (const [name, raw] of Object.entries(vars)) {
  const parts = name.split("/").map((p) => p.trim()).filter(Boolean);
  const group = GROUP[parts[0]?.toLowerCase()] ?? "other";
  let key = camel(parts.at(-1) ?? name);
  if (group === "colors") {
    const v = String(raw).trim();
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) problems.push(`${name}: ${v} is not a hex color`);
    groups.colors[key] = v.toUpperCase();
  } else if (group === "space" || group === "radius") {
    const n = Number(String(raw).replace(/px$/, ""));
    if (!Number.isFinite(n)) problems.push(`${name}: ${raw} is not a number`);
    if (/^\d/.test(key)) key = `s${key}`;
    groups[group][key] = n;
  } else {
    groups.other[name] = raw;
  }
}

if (problems.length) {
  console.error("These variables could not be read:\n- " + problems.join("\n- "));
  process.exit(1);
}

const obj = (o) => JSON.stringify(o, null, 2).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, "$1:");
console.log(`// From the Figma variables in ${file}, ${new Date().toISOString().slice(0, 10)}.`);
console.log(`export const colors = ${obj(groups.colors)};\n`);
if (Object.keys(groups.space).length) console.log(`export const space = ${obj(groups.space)};\n`);
if (Object.keys(groups.radius).length) console.log(`export const radius = ${obj(groups.radius)};\n`);
if (Object.keys(groups.other).length) console.log(`// Not placed, for a person to decide:\n// ${JSON.stringify(groups.other)}`);

const roles = ["bg", "surface", "ink", "muted", "line", "accent", "accentSoft", "primary", "onPrimary"];
const missing = roles.filter((r) => !(r in groups.colors));
if (missing.length) console.error(`Kit roles without a color yet: ${missing.join(", ")}. Map them to the design's colors by hand (Daily12Mins: accent is sage).`);
