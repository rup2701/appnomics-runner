import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { blocks, formFields, images, intakes, services, site } from "@/db/schema";
import type { NavItem } from "@/db/schema";
import { readContent, type BlockType } from "./content";
import { FIELD_TYPES, type FieldType, type PublicField } from "./intake";

export type PublicImage = { url: string; alt: string; width: number; height: number };

export async function getSite() {
  const [row] = await db.select().from(site).where(eq(site.id, 1));
  return row ?? null;
}

export async function getIntakeFields(intakeId: string, serviceNames: string[]): Promise<PublicField[]> {
  const rows = await db
    .select()
    .from(formFields)
    .where(eq(formFields.intakeId, intakeId))
    .orderBy(asc(formFields.position), asc(formFields.id));
  return rows.map((r) => {
    const fromServices = r.optionsFrom === "services";
    return {
      key: r.key,
      label: r.label,
      type: (FIELD_TYPES as readonly string[]).includes(r.type) ? (r.type as FieldType) : "text",
      required: r.required,
      options: fromServices ? serviceNames : (r.options ?? []),
      fromServices,
    };
  });
}

export async function getVisibleServices() {
  return db.select().from(services).where(eq(services.visible, true)).orderBy(asc(services.position), asc(services.id));
}

/** Everything the public page needs, and only public fields. Never the address or a hidden email. */
export async function getPublicPage() {
  const s = await getSite();
  if (!s) return null;
  const blockRows = await db.select().from(blocks).orderBy(asc(blocks.position));
  const visibleBlocks = blockRows.filter((b) => b.visible);
  const svc = await getVisibleServices();
  const intakeRows = await db.select().from(intakes).orderBy(asc(intakes.position));

  const imageIds = new Set<string>();
  for (const b of visibleBlocks) {
    const id = (b.content as { imageId?: unknown }).imageId;
    if (typeof id === "string") imageIds.add(id);
  }
  for (const x of svc) if (x.imageId) imageIds.add(x.imageId);
  const imgRows = imageIds.size ? await db.select().from(images).where(inArray(images.id, [...imageIds])) : [];
  const imgMap = new Map<string, PublicImage>(
    imgRows.filter((i) => i.alt.trim()).map((i) => [i.id, { url: i.url, alt: i.alt, width: i.width, height: i.height }]),
  );

  const serviceNames = svc.map((x) => x.name);
  const forms = await Promise.all(
    intakeRows.map(async (i) => ({
      id: i.id,
      kind: i.kind,
      calledOne: i.calledOne,
      submitLabel: i.submitLabel,
      confirmNote: i.confirmNote,
      successMessage: i.successMessage,
      privacyNote: i.privacyNote,
      fields: await getIntakeFields(i.id, serviceNames),
    })),
  );

  const visibleIds = new Set(visibleBlocks.map((b) => b.id));
  const nav: NavItem[] = (s.nav ?? []).filter((n) => visibleIds.has(n.target));

  return {
    site: {
      name: s.name,
      oneLiner: s.oneLiner,
      hours: s.hours?.trim() || null,
      areaShown: s.areaShown?.trim() || null,
      phone: s.phone?.trim() || null,
      email: s.showEmail && s.notifyEmail ? s.notifyEmail : null,
      links: (s.links ?? []).filter((l) => /^https?:\/\//.test(l.url)),
      credit: s.credit,
    },
    nav,
    blocks: visibleBlocks.map((b) => ({ id: b.id, type: b.type as BlockType, content: b.content })),
    services: svc.map((x) => ({
      id: x.id,
      name: x.name,
      text: x.text,
      limits: x.limits,
      price: x.price?.trim() || null,
      image: x.imageId ? (imgMap.get(x.imageId) ?? null) : null,
    })),
    images: imgMap,
    forms,
    visibleIds,
  };
}

export type PublicPage = NonNullable<Awaited<ReturnType<typeof getPublicPage>>>;
export { readContent };
