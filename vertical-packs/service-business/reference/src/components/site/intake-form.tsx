"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HONEYPOT_NAME } from "@/lib/honeypot";
import { displayLabel, MAX_LEN, MESSAGES, shownFields, validateAnswers, type PublicField } from "@/lib/intake";
import { CHOOSE_EVENT } from "./choose-service";

type Form = { id: string; submitLabel: string; confirmNote: string; successMessage: string; privacyNote: string; fields: PublicField[] };

const newKey = () => {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // An http address that is not localhost has no randomUUID.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};
const today = () => new Date().toLocaleDateString("en-CA");
const isContact = (f: PublicField) => f.type === "email" || f.type === "tel";
const AUTOCOMPLETE: Record<string, string> = { email: "email", phone: "tel", full_name: "name", name: "name" };

export function IntakeForm({ form, jobLegend, contactLegend }: { form: Form; jobLegend: string; contactLegend: string }) {
  const uid = useId();
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const key = useRef<string | null>(null);
  const busy = useRef(false);
  const trap = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);
  const fields = shownFields(form.fields);
  const serviceKey = form.fields.find((f) => f.fromServices)?.key;

  useEffect(() => {
    if (!serviceKey) return;
    const choose = (e: Event) => {
      setValues((v) => ({ ...v, [serviceKey]: (e as CustomEvent<string>).detail }));
      setErrors(({ [serviceKey]: _, ...rest }) => rest);
    };
    window.addEventListener(CHOOSE_EVENT, choose);
    return () => window.removeEventListener(CHOOSE_EVENT, choose);
  }, [serviceKey]);

  useEffect(() => {
    if (state === "done") done.current?.focus();
  }, [state]);

  function show(fieldErrors: Record<string, string>, general?: string) {
    setErrors(fieldErrors);
    setFormError(general ?? "");
    const first = fields.find((f) => fieldErrors[f.key]);
    if (first) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[name="${first.key}"]`)?.focus());
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    const local = validateAnswers(form.fields, values, today());
    if (!local.ok) return show(local.fieldErrors, local.formError);
    busy.current = true;
    setState("sending");
    show({});
    key.current ??= newKey();
    try {
      const q = new URLSearchParams(window.location.search);
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intakeId: form.id, submissionKey: key.current, answers: values, source: q.get("src") ?? q.get("utm_source") ?? "", [HONEYPOT_NAME]: trap.current?.value ?? "" }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; fieldErrors?: Record<string, string>; formError?: string };
      if (res.ok && out.ok) return setState("done");
      setState("idle");
      const known = Object.keys(out.fieldErrors ?? {}).length > 0;
      show(out.fieldErrors ?? {}, out.formError ?? (known ? undefined : MESSAGES.general));
    } catch {
      setState("idle");
      show({}, MESSAGES.general);
    } finally {
      busy.current = false;
    }
  }

  if (state === "done") {
    return (
      <div ref={done} tabIndex={-1} role="status" data-success className="rounded-3xl bg-surface p-8 outline-none md:p-12">
        <p className="font-display text-3xl font-medium leading-snug text-ink">{form.successMessage}</p>
      </div>
    );
  }

  const field = (f: PublicField) => {
    const id = `${uid}-${f.key}`;
    const { text, optionalMark } = displayLabel(f);
    const error = errors[f.key];
    const common = {
      id,
      name: f.key,
      value: values[f.key] ?? "",
      required: f.required,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? `${id}-error` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const value = e.target.value;
        setValues((v) => ({ ...v, [f.key]: value }));
        if (error) setErrors(({ [f.key]: _, ...rest }) => rest);
      },
    };
    return (
      <div key={f.key} data-field={f.key}>
        <Label htmlFor={id}>
          {text}
          {optionalMark && <span className="font-normal text-muted"> (optional)</span>}
        </Label>
        <div className="mt-2">
          {f.type === "select" ? (
            <Select {...common}>
              <option value="">Choose one</option>
              {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
            </Select>
          ) : f.type === "textarea" ? (
            <Textarea {...common} maxLength={MAX_LEN.textarea} />
          ) : (
            <Input
              {...common}
              type={f.type === "number" ? "text" : f.type}
              inputMode={f.type === "number" ? "decimal" : undefined}
              min={f.type === "date" ? today() : undefined}
              maxLength={f.type === "date" ? undefined : MAX_LEN[f.type]}
              autoComplete={AUTOCOMPLETE[f.key] ?? "off"}
            />
          )}
        </div>
        {error && <p id={`${id}-error`} data-error className="mt-2 font-semibold text-danger">{error}</p>}
      </div>
    );
  };
  const job = fields.filter((f) => !isContact(f));
  const contact = fields.filter(isContact);
  const legend = "mb-5 font-display text-2xl font-medium text-ink";

  return (
    <form ref={root} noValidate onSubmit={submit} data-intake={form.id} className="rounded-3xl bg-surface p-5 md:p-10">
      {job.length > 0 && (
        <fieldset className="space-y-5">
          {jobLegend && <legend className={legend}>{jobLegend}</legend>}
          {job.map(field)}
        </fieldset>
      )}
      <fieldset className="mt-10 space-y-5">
        {contactLegend && <legend className={legend}>{contactLegend}</legend>}
        {contact.map(field)}
      </fieldset>
      <div className="hp-field" aria-hidden="true">
        <input ref={trap} type="text" name={HONEYPOT_NAME} tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      {form.confirmNote && <p data-confirm-note className="mt-8 text-lg text-ink">{form.confirmNote}</p>}
      <div aria-live="assertive">
        {formError && <p data-form-error className="mt-5 rounded-xl bg-danger-tint px-4 py-3 font-semibold text-danger">{formError}</p>}
      </div>
      <Button type="submit" size="lg" disabled={state === "sending"} className="mt-5 w-full sm:w-auto">{state === "sending" ? "Sending…" : form.submitLabel}</Button>
      {form.privacyNote && <p className="mt-4 text-base text-muted">{form.privacyNote}</p>}
    </form>
  );
}
