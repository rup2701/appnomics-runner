// Shared by the form in the browser and the server. Pure functions only.
import type { Answer } from "@/db/schema";

export const FIELD_TYPES = ["text", "textarea", "select", "date", "number", "email", "tel"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export type PublicField = {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
  fromServices: boolean;
};

export const MAX_LEN: Record<FieldType, number> = {
  text: 300,
  textarea: 4000,
  select: 200,
  date: 10,
  number: 20,
  email: 254,
  tel: 40,
};

export const MESSAGES = {
  required: (label: string) => `Please answer: ${label}`,
  email: "Please enter a valid email address",
  tel: "Please enter a phone number with at least 7 digits",
  tooLong: (max: number) => `This answer is too long. Please keep it under ${max} characters.`,
  date: "Please choose today or a later date",
  number: "Please enter a number",
  serviceGone: "I no longer offer that one here. Please choose again.",
  checkAnswers: "Please check your answers and try again.",
  rateLimited: "You have sent several requests in a few minutes. Please try again in a few minutes.",
  general: "Something went wrong, please try again. What you typed is still here.",
};

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

/** Fields shown in the form: a select with exactly one service is dropped (its value is stored anyway). */
export function shownFields(fields: PublicField[]): PublicField[] {
  return fields.filter((f) => !(f.fromServices && f.options.length <= 1));
}

/** Marks optional questions once, unless the label already says so. */
export function displayLabel(f: Pick<PublicField, "label" | "required">): { text: string; optionalMark: boolean } {
  return { text: f.label, optionalMark: !f.required && !/optional/i.test(f.label) };
}

export type ValidationResult =
  | { ok: true; answers: Answer[]; email: string; phone: string | null }
  | { ok: false; fieldErrors: Record<string, string>; formError?: string };

export function validateAnswers(
  fields: PublicField[],
  raw: Record<string, unknown>,
  today: string,
): ValidationResult {
  const fieldErrors: Record<string, string> = {};
  let formError: string | undefined;
  const answers: Answer[] = [];
  let email = "";
  let phone: string | null = null;

  for (const f of fields) {
    // A service question with no services shown is left out; with one service its value is implied.
    if (f.fromServices && f.options.length === 0) continue;
    let value = typeof raw[f.key] === "string" ? (raw[f.key] as string) : "";
    value = value.replace(/\r\n/g, "\n").trim();
    if (f.fromServices && f.options.length === 1) value = f.options[0];
    if (f.type === "email") value = value.toLowerCase();

    if (!value) {
      if (f.required) fieldErrors[f.key] = f.type === "email" ? MESSAGES.email : MESSAGES.required(f.label);
      answers.push({ key: f.key, label: f.label, value: "" });
      continue;
    }
    const max = MAX_LEN[f.type] ?? 300;
    if (value.length > max) {
      fieldErrors[f.key] = MESSAGES.tooLong(max);
      continue;
    }
    switch (f.type) {
      case "email":
        if (!EMAIL_RE.test(value)) fieldErrors[f.key] = MESSAGES.email;
        else if (!email) email = value;
        break;
      case "tel":
        if ((value.match(/\d/g) ?? []).length < 7 || !/^[0-9+().\-\s/]+$/.test(value)) fieldErrors[f.key] = MESSAGES.tel;
        else if (!phone) phone = value;
        break;
      case "date":
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) fieldErrors[f.key] = MESSAGES.date;
        else if (value < today) fieldErrors[f.key] = MESSAGES.date;
        break;
      case "number":
        if (!Number.isFinite(Number(value))) fieldErrors[f.key] = MESSAGES.number;
        break;
      case "select":
        if (!f.options.includes(value)) {
          if (f.fromServices) fieldErrors[f.key] = MESSAGES.serviceGone;
          else formError = MESSAGES.checkAnswers;
        }
        break;
    }
    answers.push({ key: f.key, label: f.label, value });
  }

  if (formError || Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors, formError };
  return { ok: true, answers, email, phone };
}
