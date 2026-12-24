"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Owner area" className="mx-auto flex max-w-4xl flex-wrap px-3 sm:gap-3">
      {items.map((i) => {
        const on = i.href === "/admin" ? path === "/admin" || path.startsWith("/admin/entries") : path.startsWith(i.href);
        return <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={cn("flex min-h-12 items-center border-b-4 px-2 font-semibold", on ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink")}>{i.label}</Link>;
      })}
    </nav>
  );
}
