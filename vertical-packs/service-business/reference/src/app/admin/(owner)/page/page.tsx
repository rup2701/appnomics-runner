import { inArray } from "drizzle-orm";
import { EditForm, type FieldDef } from "@/components/admin/forms";
import { db } from "@/db";
import { images } from "@/db/schema";
import { getBlocks } from "@/lib/admin";
import { requireOwner } from "@/lib/session";
import { storageStatus } from "@/lib/storage";
import { saveBlock } from "../../actions";

const NAMES: Record<string, string> = { hero: "Top of the page", services: "Services", area: "Where and when", about: "About", intake: "Form", footer: "Footer" };
type Def = [name: string, label: string, kind?: "text" | "textarea", hint?: string];
const FIELDS: Record<string, Def[]> = {
  hero: [["headline", "Headline"], ["subheadline", "Line under it"], ["ctaLabel", "Button label"]],
  services: [["heading", "Heading"], ["intro", "A line under the heading", "textarea", "Leave empty for none."], ["priceMissing", "Shown when a service has no price"], ["chooseLabel", "Button label on each service"]],
  area: [["heading", "Heading above the area"], ["hoursHeading", "Heading above the hours"]],
  about: [["heading", "Heading"], ["text", "About you", "textarea", "Why you do this, in your own words."]],
  intake: [["heading", "Heading"], ["nextHeading", "Heading above what happens next"], ["nextSteps", "What happens next", "textarea", "One step per line."], ["jobLegend", "Heading above the first questions"], ["contactLegend", "Heading above the contact questions"]],
  footer: [["note", "An extra line", "text", "Leave empty for none."]],
};

export default async function PageEditor() {
  await requireOwner();
  const blocks = await getBlocks();
  const ids = blocks.map((b) => b.content.imageId).filter((x): x is string => typeof x === "string");
  const pics = ids.length ? await db.select().from(images).where(inArray(images.id, ids)) : [];
  const storage = storageStatus();
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Page</h1>
      <p className="mt-2 text-lg text-muted">The parts of your page, from top to bottom. What you save is on your site right away. Your area and hours are under Settings.</p>
      {blocks.map((b) => {
        const fields: FieldDef[] = (FIELDS[b.type] ?? []).map(([name, label, kind = "text", hint]) => {
          const v = b.content[name];
          return { kind, name, label, hint, value: Array.isArray(v) ? v.join("\n") : String(v ?? "") };
        });
        if ("imageId" in b.content) {
          fields.push({ kind: "photo", label: "Photo", image: pics.find((p) => p.id === b.content.imageId) ?? null, blocked: storage.ok ? undefined : storage.reason });
          if (b.type === "hero" && b.content.imageId) fields.push({ kind: "select", name: "dimming", label: "Darken the photo behind the words", value: String(b.content.dimming ?? "soft"), options: [{ value: "none", label: "Not at all: put the words on a card" }, { value: "soft", label: "A little" }, { value: "strong", label: "A lot" }] });
        }
        fields.push({ kind: "check", name: "visible", label: "Show this on my site", checked: b.visible });
        return (
          <section key={b.id} id={b.id} data-panel={b.id} className="mt-10 scroll-mt-4 border-t-2 border-line pt-6">
            <h2 className="mb-5 font-display text-2xl font-medium">{NAMES[b.type] ?? b.type}</h2>
            <EditForm action={saveBlock.bind(null, b.id)} fields={fields} />
          </section>
        );
      })}
    </>
  );
}
