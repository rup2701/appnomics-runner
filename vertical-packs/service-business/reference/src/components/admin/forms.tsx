"use client";

import { useActionState, useId, useState, useTransition, type ReactNode } from "react";
import type { FormState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type FieldDef =
  | { kind: "text" | "textarea" | "tel" | "email" | "date" | "time"; name: string; label: string; value: string; hint?: string }
  | { kind: "select"; name: string; label: string; value: string; options: { value: string; label: string }[]; hint?: string }
  | { kind: "check"; name: string; label: string; checked: boolean; hint?: string }
  | { kind: "photo"; label: string; image: { url: string; alt: string } | null; blocked?: string };

export function Notice({ state }: { state: FormState }) {
  return (
    <div aria-live="polite" className="space-y-2">
      {state.ok && <p data-saved className="rounded-xl bg-tint px-4 py-3 font-semibold text-primary">{state.ok}</p>}
      {state.warn && <p data-warning className="rounded-xl bg-danger-tint px-4 py-3 font-semibold text-danger">{state.warn}</p>}
      {state.error && <p data-form-error className="rounded-xl bg-danger-tint px-4 py-3 font-semibold text-danger">{state.error}</p>}
    </div>
  );
}

/** One form for everything the owner edits: what was typed stays when something is not right, and saving says so. */
export function EditForm({ action, fields, submit = "Save", clearOnSave = false }: { action: (s: FormState, f: FormData) => Promise<FormState>; fields: FieldDef[]; submit?: string; clearOnSave?: boolean }) {
  const [state, setState] = useState<FormState>({});
  const [round, setRound] = useState(0);
  const [pending, start] = useTransition();
  return (
    <form
      key={round}
      noValidate
      className="space-y-5"
      // Not the form's action: React would clear what was typed when the answer is an error.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(async () => {
          const r = await action({}, data);
          setState(r);
          if (r.ok && (clearOnSave || fields.some((f) => f.kind === "photo"))) setRound((n) => n + 1);
        });
      }}
    >
      {fields.map((f) => <Field key={f.kind === "photo" ? "photo" : f.name} f={f} errors={state.errors ?? {}} />)}
      <Notice state={state} />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : submit}</Button>
    </form>
  );
}

function Problem({ id, text }: { id: string; text?: string }) {
  return text ? <p id={id} data-error className="mt-2 font-semibold text-danger">{text}</p> : null;
}

function Field({ f, errors }: { f: FieldDef; errors: Record<string, string> }) {
  const id = useId();
  if (f.kind === "check") {
    return (
      <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
        <input type="checkbox" name={f.name} defaultChecked={f.checked} className="mt-0.5 size-6 shrink-0 accent-primary" />
        <span><span className="font-semibold">{f.label}</span>{f.hint && <span className="block text-muted">{f.hint}</span>}</span>
      </label>
    );
  }
  if (f.kind === "photo") {
    return (
      <fieldset className="rounded-2xl border border-line p-4">
        <legend className="px-1 font-semibold">{f.label}</legend>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {f.image && <img src={f.image.url} alt={f.image.alt} className="mb-4 max-h-48 rounded-xl object-contain" />}
        {f.blocked ? <p className="text-muted">{f.blocked}</p> : (
          <>
            <Label htmlFor={`${id}-file`}>{f.image ? "Choose another photo" : "Choose a photo"}</Label>
            <input id={`${id}-file`} type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="mt-2 block min-h-11 w-full text-base file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border-0 file:bg-tint-strong file:px-4 file:font-semibold file:text-ink" />
            <p className="mt-1 text-muted">JPEG, PNG or WebP, up to 8 MB. Use your own photos.</p>
            <Problem id={`${id}-pe`} text={errors.photo} />
            <Label htmlFor={`${id}-alt`} className="mt-4">What the photo shows</Label>
            <Input id={`${id}-alt`} name="photoAlt" defaultValue={f.image?.alt ?? ""} className="mt-2" aria-invalid={errors.photoAlt ? true : undefined} />
            <Problem id={`${id}-ae`} text={errors.photoAlt} />
            {f.image && <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" name="removePhoto" className="size-6 accent-primary" /> Take this photo off the site</label>}
          </>
        )}
      </fieldset>
    );
  }
  const error = errors[f.name];
  const p = { id, name: f.name, defaultValue: f.value, className: "mt-2", "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-e` : f.hint ? `${id}-h` : undefined };
  return (
    <div>
      <Label htmlFor={id}>{f.label}</Label>
      {f.hint && <p id={`${id}-h`} className="text-muted">{f.hint}</p>}
      {f.kind === "textarea" ? <Textarea {...p} /> : f.kind === "select" ? <Select {...p}>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select> : <Input {...p} type={f.kind} />}
      <Problem id={`${id}-e`} text={error} />
    </div>
  );
}

/** A button for an action that cannot be undone: it asks once, in place. */
export function ConfirmButton({ action, label, question, yes }: { action: () => Promise<void>; label: string; question: string; yes: string }) {
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();
  if (!asking) return <Button type="button" variant="quiet" size="sm" onClick={() => setAsking(true)}>{label}</Button>;
  return (
    <div role="group" aria-label={question} className="flex flex-wrap items-center gap-3 rounded-2xl bg-danger-tint p-4">
      <p className="w-full font-semibold">{question}</p>
      <Button type="button" variant="danger" size="sm" disabled={pending} onClick={() => start(async () => { await action(); setAsking(false); })}>{pending ? "Working…" : yes}</Button>
      <Button type="button" variant="quiet" size="sm" autoFocus onClick={() => setAsking(false)}>Keep it</Button>
    </div>
  );
}

export function ActionButton({ action, children, label, disabled }: { action: () => Promise<void>; children: ReactNode; label?: string; disabled?: boolean }) {
  const [pending, start] = useTransition();
  return <Button type="button" variant="quiet" size="sm" aria-label={label} disabled={disabled || pending} onClick={() => start(action)}>{children}</Button>;
}

export function SignInForm({ action }: { action: (s: FormState, f: FormData) => Promise<FormState> }) {
  const [state, run, pending] = useActionState(action, {} as FormState);
  return (
    <form action={run} className="space-y-5">
      <div><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email ?? ""} key={state.email} className="mt-2" /></div>
      <div><Label htmlFor="password">Password</Label><Input id="password" name="password" type="password" autoComplete="current-password" required className="mt-2" /></div>
      <Notice state={state} />
      <Button type="submit" size="lg" disabled={pending} className="w-full">{pending ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}

/** One press per step, with an undo. It says plainly that the customer is not told. */
export function Steps({ id, step, steps, move }: { id: string; step: string; steps: string[]; move: (id: string, to: string) => Promise<{ ok: boolean; from?: string }> }) {
  const [said, setSaid] = useState<{ text: string; undo?: string } | null>(null);
  const [pending, start] = useTransition();
  const go = (to: string, undoing = false) =>
    start(async () => {
      const r = await move(id, to);
      setSaid(r.ok ? { text: undoing ? `Back in ${to}.` : `Moved to ${to}.`, undo: undoing ? undefined : r.from } : { text: "That did not work. Please reload the page and try again." });
    });
  return (
    <div>
      <div role="group" aria-label="Steps" className="flex flex-wrap gap-2">
        {steps.map((s) => (
          <Button key={s} type="button" variant={s === step ? "default" : "outline"} aria-pressed={s === step} disabled={pending} onClick={() => s !== step && go(s)} className={cn("flex-1 sm:flex-none", s === step && "disabled:opacity-100")}>{s}</Button>
        ))}
      </div>
      <div aria-live="polite">
        {said && (
          <p data-moved className="mt-3 flex flex-wrap items-center gap-2 font-semibold text-primary">
            {said.text}
            {said.undo && said.undo !== step && <button type="button" onClick={() => go(said.undo!, true)} className="min-h-11 px-2 underline underline-offset-4">Undo</button>}
          </p>
        )}
      </div>
    </div>
  );
}
