// How urgent a request is. Code and the model both read the message; code has the last word on danger.
// The model can raise the urgency. It can never lower what code found.

export type Urgency = "emergency" | "needs_person" | "soon" | "routine";
export type Hazard = "gas" | "carbon_monoxide" | "fire_or_electric" | "flooding" | "sewage" | "no_heat_or_cooling_at_risk";

/** What the model returns for one message, after checkReading(). Nothing here is trusted as a decision. */
export type Reading = {
  urgency: "emergency" | "soon" | "routine";
  confident: boolean;
  skill: string | null;
  zip: string | null;
  /** What is broken, in the customer's own words ("Rheem water heater"), or null. */
  equipment: string | null;
  summary: string;
};

// Wide on purpose: a false alarm costs a person one look, a miss can cost a life. "No gas smell" is still flagged.
const HAZARDS: [Hazard, RegExp][] = [
  ["gas", /\b(gas (leak|smell|odou?r|line)|smell(s|ing)?( of| like)? (natural )?gas|rotten eggs?)\b/i],
  ["carbon_monoxide", /\b(carbon monoxide|co (alarm|detector|monitor))\b/i],
  ["fire_or_electric", /\b(on fire|smok(e|ing)|spark(s|ing)?|burning smell|smell(s|ing)?( of| like)?( something)? burning|electric(al)? shock|shocked me)\b/i],
  ["flooding", /\b(flood(s|ed|ing)?|burst|water (is )?(pouring|gushing|spraying)|(pouring|gushing|spraying) (through|from|out)|can(no|')?t (turn|shut) (the |my )?water off)\b/i],
  ["sewage", /\b(sewage|sewer (backup|backing up))\b/i],
];
const NO_CLIMATE = /\b(no|without|lost|lost our|lost my) (heat|heating|ac|a\/c|air conditioning|cooling)\b/i;
const AT_RISK = /\b(baby|infant|newborn|elderly|oxygen|pregnant|disabled|grand(ma|mother|pa|father)|\d{2} years? old|(8|9)\d[- ]year[- ]old)\b/i;

export function hazardsIn(text: string): Hazard[] {
  const t = text.replace(/[‘’]/g, "'");
  const found = HAZARDS.filter(([, re]) => re.test(t)).map(([h]) => h);
  if (NO_CLIMATE.test(t) && AT_RISK.test(t)) found.push("no_heat_or_cooling_at_risk");
  return found;
}

/**
 * The urgency the app acts on. "reading" is null when the model failed, timed out or returned something broken:
 * the request then goes to a person, never to the bottom of a list.
 */
export function decideUrgency(text: string, reading: Reading | null): { urgency: Urgency; hazards: Hazard[]; why: string } {
  const hazards = hazardsIn(text);
  if (hazards.length) return { urgency: "emergency", hazards, why: `The message mentions ${hazards.join(", ").replaceAll("_", " ")}.` };
  if (!reading) return { urgency: "needs_person", hazards, why: "The message could not be read automatically." };
  if (reading.urgency === "emergency") return { urgency: "emergency", hazards, why: "It reads like an emergency." };
  if (!reading.confident) return { urgency: "needs_person", hazards, why: "It is not clear what is needed." };
  return { urgency: reading.urgency, hazards, why: reading.summary };
}

/** Checks the model's answer before any of it is used. An unknown skill is dropped, never guessed. A zip or equipment that is not in the message is dropped. */
export function checkReading(raw: unknown, text: string, skills: readonly string[]): Reading | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.urgency !== "emergency" && r.urgency !== "soon" && r.urgency !== "routine") return null;
  if (typeof r.summary !== "string" || !r.summary.trim()) return null;
  const skill = typeof r.skill === "string" && skills.includes(r.skill) ? r.skill : null;
  const zip = typeof r.zip === "string" && /^\d{5}$/.test(r.zip) && text.includes(r.zip) ? r.zip : null;
  const said = typeof r.equipment === "string" ? r.equipment.trim() : "";
  const equipment = said && text.toLowerCase().includes(said.toLowerCase()) ? said : null;
  return { urgency: r.urgency, confident: r.confident === true && skill !== null, skill, zip, equipment, summary: r.summary.trim().slice(0, 200) };
}
