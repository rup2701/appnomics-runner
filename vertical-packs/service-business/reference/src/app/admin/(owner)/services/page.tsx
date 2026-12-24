import { ArrowDown, ArrowUp } from "lucide-react";
import { asc } from "drizzle-orm";
import { ActionButton, ConfirmButton, EditForm, type FieldDef } from "@/components/admin/forms";
import { db } from "@/db";
import { blocks, images, services } from "@/db/schema";
import { requireOwner } from "@/lib/session";
import { storageStatus } from "@/lib/storage";
import { deleteService, moveService, saveService } from "../../actions";

export default async function ServicesEditor() {
  await requireOwner();
  const [list, pics, all] = await Promise.all([db.select().from(services).orderBy(asc(services.position), asc(services.id)), db.select().from(images), db.select().from(blocks)]);
  const missing = String(all.find((b) => b.type === "services")?.content.priceMissing ?? "Ask me for a price");
  const storage = storageStatus();
  const fields = (s?: (typeof list)[number]): FieldDef[] => [
    { kind: "text", name: "name", label: "Name", value: s?.name ?? "" },
    { kind: "textarea", name: "text", label: "What it is", value: s?.text ?? "" },
    { kind: "textarea", name: "limits", label: "Good to know", hint: "One short line each, for example: 3 days maximum.", value: s?.limits.join("\n") ?? "" },
    { kind: "text", name: "price", label: "Price", hint: `Shown exactly as you type it. When empty, your site says “${missing}”.`, value: s?.price ?? "" },
    { kind: "photo", label: "Photo", image: pics.find((p) => p.id === s?.imageId) ?? null, blocked: storage.ok ? undefined : storage.reason },
    { kind: "check", name: "visible", label: "Show this on my site", checked: s?.visible ?? true },
  ];
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Services</h1>
      <p className="mt-2 text-lg text-muted">What customers can ask you for, in the order they see it.</p>
      {list.map((s, i) => (
        <section key={s.id} data-panel={s.id} className="mt-10 border-t-2 border-line pt-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-medium">{s.name}</h2>
            <div className="flex gap-2">
              <ActionButton action={moveService.bind(null, s.id, -1)} label={`Move ${s.name} up`} disabled={i === 0}><ArrowUp aria-hidden="true" /></ActionButton>
              <ActionButton action={moveService.bind(null, s.id, 1)} label={`Move ${s.name} down`} disabled={i === list.length - 1}><ArrowDown aria-hidden="true" /></ActionButton>
            </div>
          </div>
          <EditForm action={saveService.bind(null, s.id)} fields={fields(s)} />
          <div className="mt-4"><ConfirmButton action={deleteService.bind(null, s.id)} label="Remove this service" question={`Remove ${s.name} from your site? Earlier entries keep it.`} yes="Remove" /></div>
        </section>
      ))}
      <details data-panel="new" className="mt-10 border-t-2 border-line pt-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-display text-2xl font-medium text-primary">Add a service</summary>
        <div className="mt-5"><EditForm action={saveService.bind(null, null)} submit="Add this service" clearOnSave fields={fields()} /></div>
      </details>
    </>
  );
}
