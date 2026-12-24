import Link from "next/link";
import { ActionButton, ConfirmButton } from "@/components/admin/forms";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmtDate, getIntakes, headline, listEntries, openTodos, recentProblems, sampleCount, stepCounts } from "@/lib/admin";
import { requireOwner } from "@/lib/session";
import { cn, siteUrl } from "@/lib/utils";
import { clearProblems, deleteSamples, dismissTodo } from "../actions";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const chip = "flex min-h-11 items-center gap-2 rounded-full border-2 px-4 font-semibold";

export default async function Inbox({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireOwner();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim().slice(0, 200) : "");
  const intakes = await getIntakes();
  const intake = intakes.find((i) => i.id === one("in")) ?? intakes[0];
  if (!intake) return <p className="text-lg">Customers cannot send anything yet: this site has no form.</p>;
  const first = intake.steps[0];
  const q = one("q");
  // It opens on what is new. "all" shows everything, and so does a search.
  const asked = one("step");
  const step = asked === "all" || (q && !asked) ? "" : intake.steps.includes(asked) ? asked : first;
  const page = Math.max(1, Math.min(10_000, Number.parseInt(one("page"), 10) || 1));
  const [allCounts, { rows, more }, todos, problems, samples] = await Promise.all([
    Promise.all(intakes.map((i) => stepCounts(i.id))), listEntries({ intakeId: intake.id, step, q, page }), openTodos(), recentProblems(), sampleCount(),
  ]);
  const counts = allCounts[intakes.indexOf(intake)];
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const href = (o: Record<string, string>) => `/admin?${new URLSearchParams({ ...(intakes.length > 1 ? { in: intake.id } : {}), ...o })}`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-semibold">{cap(intake.calledMany)}</h1>
        <a href={`/admin/export?in=${intake.id}`} className={buttonVariants({ variant: "quiet", size: "sm" })}>Download as a spreadsheet</a>
      </div>
      {intakes.length > 1 && (
        <nav aria-label="Kinds" className="mt-5 flex flex-wrap gap-2">
          {intakes.map((i, n) => <Link key={i.id} href={`/admin?in=${i.id}`} aria-current={i === intake ? "page" : undefined} className={cn(chip, i === intake ? "border-primary bg-tint" : "border-line")}>{cap(i.calledMany)} <span>{allCounts[n][i.steps[0]] ?? 0} {i.steps[0].toLowerCase()}</span></Link>)}
        </nav>
      )}
      <nav aria-label="Steps" className="mt-5 flex flex-wrap gap-2">
        {intake.steps.map((s) => <Link key={s} href={href({ step: s, ...(q ? { q } : {}) })} data-step={s} aria-current={s === step ? "true" : undefined} className={cn(chip, s === step ? "border-primary bg-primary text-on-primary" : "border-line bg-surface")}>{s} <span data-count>{counts[s] ?? 0}</span></Link>)}
        <Link href={href({ step: "all", ...(q ? { q } : {}) })} aria-current={!step ? "true" : undefined} className={cn(chip, !step ? "border-primary bg-primary text-on-primary" : "border-line bg-surface")}>All <span>{total}</span></Link>
      </nav>
      <form className="mt-5 flex gap-2" role="search">
        {intakes.length > 1 && <input type="hidden" name="in" value={intake.id} />}
        <Input name="q" defaultValue={q} aria-label="Search by name, email or answer" placeholder="Name, email or answer" />
        <button className={buttonVariants({ variant: "outline" })}>Search</button>
      </form>

      {rows.length === 0 ? (
        <div data-empty className="mt-6 rounded-3xl bg-tint p-6 text-lg">
          {q ? <p>Nothing matches “{q}”.</p> : step && total > 0 ? <p>None in {step} right now.</p> : (
            <><p className="font-semibold">When someone sends a {intake.calledOne}, it appears here.</p><p className="mt-2 text-muted">Share your site to get the first one: <a className="break-all font-semibold text-primary underline" href="/">{siteUrl()}</a></p></>
          )}
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((e) => {
            const h = headline(e.answers);
            const fresh = !e.seenAt;
            return (
              <li key={e.id}>
                <Link href={`/admin/entries/${e.id}`} data-entry className={cn("block rounded-2xl border-2 bg-surface p-4 hover:border-primary", fresh ? "border-accent" : "border-line")}>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className={cn("break-words text-lg", fresh ? "font-bold" : "font-semibold")}>{h.title}</span>
                    {fresh && <span className="rounded-full bg-primary px-3 py-0.5 text-sm font-semibold text-on-primary">Not opened yet</span>}
                    {e.isSample && <span className="rounded-full bg-tint-strong px-3 py-0.5 text-sm font-semibold">Sample</span>}
                    <span className="ml-auto text-muted">{step ? fmtDate(e.createdAt) : `${e.step} · ${fmtDate(e.createdAt)}`}</span>
                  </span>
                  <span className="mt-1 block break-words text-muted">{h.line}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {(page > 1 || more) && (
        <div className="mt-5 flex gap-3">
          {page > 1 && <Link className={buttonVariants({ variant: "quiet" })} href={href({ step: step || "all", ...(q ? { q } : {}), page: String(page - 1) })}>Newer</Link>}
          {more && <Link className={buttonVariants({ variant: "quiet" })} href={href({ step: step || "all", ...(q ? { q } : {}), page: String(page + 1) })}>Older</Link>}
        </div>
      )}
      {samples > 0 && (
        <div data-samples className="mt-6 flex flex-wrap items-center gap-3 text-muted">
          <p>The ones marked Sample are made up, to show you how this works. They are not counted.</p>
          <ActionButton action={deleteSamples}>Remove the samples</ActionButton>
        </div>
      )}
      {todos.length > 0 && (
        <section className="mt-12" aria-labelledby="todo">
          <h2 id="todo" className="font-display text-2xl font-medium">Still to add</h2>
          <ul className="mt-3">
            {todos.map((t) => (
              <li key={t.id} data-todo={t.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
                <Link href={t.href} className="flex min-h-11 max-w-prose flex-1 basis-60 items-center font-semibold text-primary underline underline-offset-4">{t.label}</Link>
                <ActionButton action={dismissTodo.bind(null, t.id)} label={`Done or not needed: ${t.label}`}>Done or not needed</ActionButton>
              </li>
            ))}
          </ul>
        </section>
      )}
      {problems.length > 0 && (
        <section className="mt-12" aria-labelledby="problems">
          <h2 id="problems" className="font-display text-2xl font-medium">Recent problems</h2>
          <ul className="mt-3 space-y-3">{problems.map((p) => <li key={p.id} data-problem className="break-words border-t border-line pt-3"><span className="text-muted">{fmtDate(p.createdAt)}</span><br />{p.message}</li>)}</ul>
          <div className="mt-4"><ConfirmButton action={clearProblems} label="Clear this list" question="Clear the list of problems?" yes="Clear" /></div>
        </section>
      )}
    </>
  );
}
