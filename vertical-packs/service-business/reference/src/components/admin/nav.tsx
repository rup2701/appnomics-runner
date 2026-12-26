"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string };

/** The day-to-day pages first. Everything that changes the site is under the last item, which opens its own row. */
export function AdminNav({ items, site }: { items: Item[]; site: Item[] }) {
  const path = usePathname();
  const editing = site.some((i) => path.startsWith(i.href));
  const isOn = (href: string) =>
    href === "/admin" ? path === "/admin" : href === "/admin/page" ? editing : path.startsWith(href) || (href === "/admin/requests" && path.startsWith("/admin/entries"));
  return (
    <>
      <nav aria-label="Owner area" className="mx-auto flex max-w-4xl flex-wrap px-3 sm:gap-3">
        {items.map((i) => (
          <Link key={i.href} href={i.href} aria-current={isOn(i.href) ? "page" : undefined} className={cn("flex min-h-12 items-center border-b-4 px-2 font-semibold", isOn(i.href) ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink")}>{i.label}</Link>
        ))}
      </nav>
      {editing && (
        <nav aria-label="Edit site" className="border-t border-line bg-tint">
          <div className="mx-auto flex max-w-4xl flex-wrap px-3 sm:gap-3">
            {site.map((i) => (
              <Link key={i.href} href={i.href} aria-current={path.startsWith(i.href) ? "page" : undefined} className={cn("flex min-h-11 items-center px-2 font-semibold", path.startsWith(i.href) ? "text-primary underline decoration-2 underline-offset-8" : "text-muted hover:text-ink")}>{i.label}</Link>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
