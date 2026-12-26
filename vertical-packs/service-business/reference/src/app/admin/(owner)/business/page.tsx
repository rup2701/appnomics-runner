import Link from "next/link";
import { EditForm } from "@/components/admin/forms";
import { getIntakes } from "@/lib/admin";
import { getBusiness } from "@/lib/business";
import { getSite, getVisibleServices } from "@/lib/data";
import { requireOwner } from "@/lib/session";
import { BRIEF_DOC } from "@/seed/business-data";
import { RESEARCH } from "@/seed/research-data";
import { saveBusiness } from "../../actions";

const h2 = "font-display text-2xl font-medium";
const link = "font-semibold text-primary underline underline-offset-4";

export default async function MyBusiness() {
  await requireOwner();
  const [b, site, services, intakes] = await Promise.all([getBusiness(), getSite(), getVisibleServices(), getIntakes()]);
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">My business</h1>
      <p className="mt-2 max-w-prose text-lg text-muted">What we understood when we made your site. Only you see this page.</p>

      <section data-understood className="mt-8" aria-labelledby="understood">
        <h2 id="understood" className={h2}>In a few lines</h2>
        <ul className="mt-3 max-w-prose list-disc space-y-2 pl-6 text-lg">{b.understood.map((l) => <li key={l} className="break-words">{l}</li>)}</ul>
      </section>

      <section className="mt-10" aria-labelledby="now">
        <h2 id="now" className={h2}>On your site now</h2>
        <dl className="mt-3">
          <div className="border-t border-line py-3"><dt className="text-muted">What you offer</dt><dd className="font-semibold">{services.length ? services.map((s) => `${s.name}${s.price ? `, ${s.price}` : ""}`).join(" · ") : "Nothing is shown"} <Link href="/admin/services" className={`${link} ml-2`}>Change</Link></dd></div>
          <div className="border-t border-line py-3"><dt className="text-muted">Where</dt><dd className="font-semibold">{site?.areaShown || "Not shown"} <Link href="/admin/settings" className={`${link} ml-2`}>Change</Link></dd></div>
          <div className="border-t border-line py-3"><dt className="text-muted">Days and hours</dt><dd className="font-semibold">{site?.hours || "Not shown"} <Link href="/admin/settings" className={`${link} ml-2`}>Change</Link></dd></div>
        </dl>
      </section>

      {b.care.length > 0 && (
        <section data-care className="mt-10 rounded-3xl bg-tint p-6" aria-labelledby="care">
          <h2 id="care" className={h2}>Handle with care</h2>
          <p className="mt-1 text-muted">What must never go wrong for you or your customers.</p>
          <ul className="mt-3 max-w-prose list-disc space-y-2 pl-6">{b.care.map((l) => <li key={l} className="break-words">{l}</li>)}</ul>
        </section>
      )}

      <section data-documents className="mt-10" aria-labelledby="documents">
        <h2 id="documents" className={h2}>Your documents</h2>
        <ul className="mt-3">
          {RESEARCH && <li className="border-t border-line py-3"><Link href="/admin/business/research" className={`${link} text-lg`}>{RESEARCH.title}: what we found</Link><p className="text-muted">{RESEARCH.summary}</p></li>}
          <li className="border-t border-line py-3"><Link href="/admin/business/brief" className={`${link} text-lg`}>Your brief</Link><p className="text-muted">What you approved{BRIEF_DOC.approved && ` on ${BRIEF_DOC.approved}`}, before the site was made.</p></li>
          {intakes.map((i) => <li key={i.id} className="border-t border-line py-3"><a href={`/admin/export?in=${i.id}`} className={`${link} text-lg`}>All your {i.calledMany}, as a spreadsheet</a><p className="text-muted">Opens in Excel, Numbers or Google Sheets.</p></li>)}
        </ul>
      </section>

      <details data-edit className="mt-10 rounded-2xl border border-line p-5">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold text-primary">Something off? Change it</summary>
        <p className="mb-5 text-muted">This changes your notes here, not your site.</p>
        <EditForm action={saveBusiness} fields={[
          { kind: "textarea", name: "understood", label: "Your business in a few lines", hint: "One thought per line.", value: b.understood.join("\n") },
          { kind: "textarea", name: "care", label: "Handle with care", hint: "One rule per line.", value: b.care.join("\n") },
        ]} />
      </details>
    </>
  );
}
