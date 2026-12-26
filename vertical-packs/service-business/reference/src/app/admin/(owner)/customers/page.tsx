import Link from "next/link";
import { SampleTag } from "@/components/admin/days";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmtDate, getIntakes } from "@/lib/admin";
import { listCustomers } from "@/lib/business";
import { requireOwner } from "@/lib/session";

export default async function Customers({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireOwner();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 200) : "";
  const page = Math.max(1, Math.min(10_000, Number.parseInt(typeof sp.page === "string" ? sp.page : "", 10) || 1));
  const [{ rows, more }, intakes] = await Promise.all([listCustomers(q, page), getIntakes()]);
  const one = intakes.length === 1 ? intakes[0].calledOne : "message", many = intakes.length === 1 ? intakes[0].calledMany : "messages";
  const href = (n: number) => `/admin/customers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Customers</h1>
      <p className="mt-2 max-w-prose text-lg text-muted">Everyone who sent you a {one}, matched by their email.</p>
      <form className="mt-5 flex gap-2" role="search">
        <Input name="q" defaultValue={q} aria-label="Search customers by name, email or answer" placeholder="Name, email or answer" />
        <button className={buttonVariants({ variant: "outline" })}>Search</button>
      </form>
      {rows.length === 0 ? (
        <div data-empty className="mt-6 rounded-3xl bg-tint p-6 text-lg">{q ? <p>Nobody matches “{q}”.</p> : <p className="font-semibold">When someone sends you a {one}, they appear here.</p>}</div>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((c) => (
            <li key={c.email}>
              <Link data-person href={`/admin/customers/${c.id}`} className="block rounded-2xl border-2 border-line bg-surface p-4 hover:border-primary">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="break-words text-lg font-semibold">{c.name || c.about || c.email}{c.name && c.about && <span className="font-normal text-muted"> with {c.about}</span>}</span>
                  {c.isSample && <SampleTag />}
                  <span className="ml-auto text-muted">{c.count} {c.count === 1 ? one : many} · last {fmtDate(c.last)}</span>
                </span>
                <span className="mt-1 block break-all text-muted">{c.email}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || more) && (
        <div className="mt-5 flex gap-3">
          {page > 1 && <Link className={buttonVariants({ variant: "quiet" })} href={href(page - 1)}>Newer</Link>}
          {more && <Link className={buttonVariants({ variant: "quiet" })} href={href(page + 1)}>Older</Link>}
        </div>
      )}
    </>
  );
}
