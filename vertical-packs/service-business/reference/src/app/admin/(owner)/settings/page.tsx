import { EditForm } from "@/components/admin/forms";
import { getSite } from "@/lib/data";
import { requireOwner } from "@/lib/session";
import { saveSettings } from "../../actions";

export default async function Settings() {
  await requireOwner();
  const s = await getSite();
  if (!s) return <p>This site has no content yet.</p>;
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Settings</h1>
      <p className="mb-8 mt-2 text-lg text-muted">Your home address is not here on purpose: it is never on your site.</p>
      <EditForm action={saveSettings} fields={[
        { kind: "text", name: "name", label: "Name of your business", hint: "On your site.", value: s.name },
        { kind: "textarea", name: "oneLiner", label: "What you do, in one sentence", hint: "At the bottom of your site and in search results.", value: s.oneLiner },
        { kind: "text", name: "areaShown", label: "Your area", hint: "On your site. A neighborhood or city, never your address.", value: s.areaShown ?? "" },
        { kind: "textarea", name: "hours", label: "Days and hours", hint: "On your site. Leave empty to show none.", value: s.hours ?? "" },
        { kind: "tel", name: "phone", label: "Phone number", hint: "On your site when filled in.", value: s.phone ?? "" },
        { kind: "email", name: "notifyEmail", label: "Email that hears about new ones", hint: "Private, unless you choose to show it below.", value: s.notifyEmail ?? "" },
        { kind: "check", name: "showEmail", label: "Show this email on my site", checked: s.showEmail },
        { kind: "textarea", name: "links", label: "Links", hint: "On your site. One per line, like: Instagram | https://instagram.com/yourname", value: s.links.map((l) => `${l.label} | ${l.url}`).join("\n") },
      ]} />
    </>
  );
}
