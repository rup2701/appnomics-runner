import { ArrowDown, ArrowUp } from "lucide-react";
import { asc } from "drizzle-orm";
import { ActionButton, ConfirmButton, EditForm, type FieldDef } from "@/components/admin/forms";
import { db } from "@/db";
import { formFields } from "@/db/schema";
import { getIntakes } from "@/lib/admin";
import { requireOwner } from "@/lib/session";
import { deleteField, moveField, saveField, saveIntake, saveSteps } from "../../actions";

const KINDS = [["text", "A short answer"], ["textarea", "A longer answer"], ["select", "A choice from a list"], ["date", "A date"], ["number", "A number"], ["tel", "A phone number"]].map(([value, label]) => ({ value, label }));

export default async function FormEditor() {
  await requireOwner();
  const [intakes, all] = await Promise.all([getIntakes(), db.select().from(formFields).orderBy(asc(formFields.position), asc(formFields.id))]);
  const fieldsFor = (f?: (typeof all)[number]): FieldDef[] => [
    { kind: "text", name: "label", label: "Question", value: f?.label ?? "" },
    ...(f?.type === "email" || f?.optionsFrom ? [] : ([
      { kind: "select", name: "type", label: "Kind of answer", value: f?.type ?? "text", options: KINDS },
      { kind: "textarea", name: "options", label: "Choices", hint: "Only for a choice from a list. One per line.", value: f?.options?.join("\n") ?? "" },
    ] satisfies FieldDef[])),
    ...(f?.type === "email" ? [] : ([{ kind: "check", name: "required", label: "Customers must answer this", checked: f?.required ?? false }] satisfies FieldDef[])),
  ];
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Form</h1>
      <p className="mt-2 text-lg text-muted">What customers answer, and what they read. A short form gets more answers, so ask only what you need to say yes or no.</p>
      {intakes.map((i) => {
        const mine = all.filter((f) => f.intakeId === i.id);
        return (
          <div key={i.id} data-form={i.id}>
            <h2 className="mt-10 border-t-2 border-line pt-6 font-display text-3xl font-medium">Questions for a {i.calledOne}</h2>
            <ul className="mt-4">
              {mine.map((f, n) => (
                <li key={f.id} data-question={f.key} className="border-t border-line">
                  <div className="flex items-start gap-2 py-2">
                    <details className="min-w-0 flex-1">
                      <summary className="min-h-11 cursor-pointer py-2.5 text-lg font-semibold">{f.label}{!f.required && !/optional/i.test(f.label) && <span className="font-normal text-muted"> (optional)</span>}</summary>
                      <div className="pb-5 pt-3">
                        {f.optionsFrom && <p className="mb-4 text-muted">The choices are the services on your site.</p>}
                        {f.type === "email" && <p className="mb-4 text-muted">This one always stays, because it is how you answer.</p>}
                        <EditForm action={saveField.bind(null, i.id, f.id)} fields={fieldsFor(f)} />
                        {f.type !== "email" && <div className="mt-4"><ConfirmButton action={deleteField.bind(null, f.id)} label="Remove this question" question="Remove this question? Answers you already have stay." yes="Remove" /></div>}
                      </div>
                    </details>
                    <ActionButton action={moveField.bind(null, i.id, f.id, -1)} label={`Move up: ${f.label}`} disabled={n === 0}><ArrowUp aria-hidden="true" /></ActionButton>
                    <ActionButton action={moveField.bind(null, i.id, f.id, 1)} label={`Move down: ${f.label}`} disabled={n === mine.length - 1}><ArrowDown aria-hidden="true" /></ActionButton>
                  </div>
                </li>
              ))}
            </ul>
            <details data-question="new" className="border-t border-line pt-2">
              <summary className="min-h-11 cursor-pointer py-2.5 text-lg font-semibold text-primary">Add a question</summary>
              <div className="pt-3"><EditForm action={saveField.bind(null, i.id, null)} submit="Add this question" clearOnSave fields={fieldsFor()} /></div>
            </details>
            <section data-panel="words" className="mt-12">
              <h2 className="mb-5 font-display text-2xl font-medium">What customers read</h2>
              <EditForm action={saveIntake.bind(null, i.id)} fields={[
                { kind: "text", name: "submitLabel", label: "Button label", value: i.submitLabel },
                { kind: "textarea", name: "confirmNote", label: "Before they send", hint: "Say that you still have to confirm.", value: i.confirmNote },
                { kind: "textarea", name: "successMessage", label: "After they send", value: i.successMessage },
                { kind: "textarea", name: "privacyNote", label: "How you use their details", value: i.privacyNote },
              ]} />
            </section>
            <section data-panel="steps" className="mt-12">
              <h2 className="font-display text-2xl font-medium">Your steps</h2>
              <p className="mb-5 mt-1 text-muted">What you do with each {i.calledOne}. Only you see these. Empty a step to remove it.</p>
              <EditForm key={i.steps.join("|")} action={saveSteps.bind(null, i.id)} submit="Save steps" fields={[
                ...i.steps.map((s, n): FieldDef => ({ kind: "text", name: `step${n}`, label: n === 0 ? "Step 1, where new ones arrive" : `Step ${n + 1}`, value: s })),
                { kind: "text", name: "newStep", label: "Add a step", value: "" },
              ]} />
            </section>
          </div>
        );
      })}
    </>
  );
}
