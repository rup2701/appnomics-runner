import Link from "next/link";
import { AdminNav } from "@/components/admin/nav";
import { getIntakes } from "@/lib/admin";
import { getSite } from "@/lib/data";
import { requireOwner } from "@/lib/session";
import { signOut } from "../actions";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  const [site, intakes] = await Promise.all([getSite(), getIntakes()]);
  const first = intakes.length === 1 ? cap(intakes[0].calledMany) : "Inbox";
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-4 px-5 pt-2">
          <Link href="/admin" className="flex min-h-11 items-center font-display text-xl font-semibold">{site?.name}</Link>
          <div className="flex items-center gap-1">
            <a href="/" target="_blank" className="flex min-h-11 items-center rounded-full px-3 font-semibold text-primary hover:bg-tint">See my site</a>
            <form action={signOut}><button className="min-h-11 rounded-full px-3 font-semibold text-primary hover:bg-tint">Sign out</button></form>
          </div>
        </div>
        <AdminNav
          items={[
            { href: "/admin", label: "Home" },
            // Without a form nobody sends anything here: customers call, text or write.
            ...(intakes.length ? [{ href: "/admin/requests", label: first }, { href: "/admin/coming-up", label: "Coming up" }, { href: "/admin/customers", label: "Customers" }] : []),
            { href: "/admin/business", label: "My business" },
            { href: "/admin/page", label: "Edit site" },
          ]}
          site={[{ href: "/admin/page", label: "Page" }, { href: "/admin/services", label: "Services" }, { href: "/admin/form", label: "Form" }, { href: "/admin/settings", label: "Settings" }]}
        />
      </header>
      <main className="mx-auto max-w-4xl px-5 py-8 md:py-12">{children}</main>
    </div>
  );
}
