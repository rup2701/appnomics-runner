import { z } from "zod";

const required = (what: string, max = 200) =>
  z.string().trim().min(1, `Please fill in the ${what}.`).max(max, `Keep the ${what} under ${max} characters.`);
const optional = (max = 600) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const imageId = z.string().uuid().nullable().catch(null);

export const DIMMING = ["none", "soft", "strong"] as const;
export type Dimming = (typeof DIMMING)[number];

export const heroContent = z.object({
  headline: required("headline", 120),
  subheadline: optional(240),
  ctaLabel: required("button label", 40),
  ctaTarget: z.string().trim().min(1).max(120).catch("request"),
  imageId,
  dimming: z.enum(DIMMING).catch("soft"),
});

export const servicesContent = z.object({
  heading: required("heading", 120),
  intro: optional(400),
  priceMissing: required("line shown when there is no price", 120),
  chooseLabel: required("button label", 40),
});

export const areaContent = z.object({
  heading: required("heading", 120),
  hoursHeading: required("hours heading", 60),
});

export const aboutContent = z.object({
  heading: required("heading", 120),
  text: required("about text", 1200),
  imageId,
});

export const intakeContent = z.object({
  heading: required("heading", 120),
  nextHeading: optional(80),
  nextSteps: z.array(z.string().trim().min(1).max(240)).max(6).catch([]),
  jobLegend: optional(80),
  contactLegend: optional(80),
});

export const footerContent = z.object({
  note: optional(240),
});

export const BLOCK_SCHEMAS = {
  hero: heroContent,
  services: servicesContent,
  area: areaContent,
  about: aboutContent,
  intake: intakeContent,
  footer: footerContent,
} as const;

export type BlockType = keyof typeof BLOCK_SCHEMAS;
export type HeroContent = z.infer<typeof heroContent>;
export type ServicesContent = z.infer<typeof servicesContent>;
export type AreaContent = z.infer<typeof areaContent>;
export type AboutContent = z.infer<typeof aboutContent>;
export type IntakeContent = z.infer<typeof intakeContent>;
export type FooterContent = z.infer<typeof footerContent>;

/** Parses stored content leniently for display. */
export function readContent<T extends BlockType>(type: T, raw: unknown): z.infer<(typeof BLOCK_SCHEMAS)[T]> | null {
  const res = BLOCK_SCHEMAS[type].safeParse(raw);
  return res.success ? (res.data as z.infer<(typeof BLOCK_SCHEMAS)[T]>) : null;
}

export function fieldErrorsFrom(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const k = String(issue.path[0] ?? "_form");
    if (!out[k]) out[k] = issue.message;
  }
  return out;
}
