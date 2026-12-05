// Makes a fresh folder and a fresh database for one run.
import { access, cp, mkdir, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { config } from "./config.js";
import { themeFile, themeTokensProblem, type ThemeTokens } from "./theme-tokens.js";
import { report, writeContent } from "./consulting-content.js";
import { copyLookBase, isCompanyBrief, writeCompanyContent } from "./company-content.js";

const run = promisify(execFile);

/** The shared footer credit rule (vertical-packs/credit.md), copied into the run as specs/credit.md. */
export async function copyCredit(specsDir: string, appDir: string): Promise<boolean> {
  const from = path.join(path.dirname(path.dirname(path.resolve(specsDir))), "credit.md");
  const there = await access(from).then(() => true, () => false);
  if (there) await cp(from, path.join(appDir, "specs", "credit.md"));
  return there;
}

/** A pack may keep ready-made components next to its specs (vertical-packs/<pack>/reference). They go into the app as reference/ so the agent can copy them as written. */
export async function copyReference(specsDir: string, appDir: string): Promise<boolean> {
  const from = path.join(path.dirname(path.resolve(specsDir)), "reference");
  const there = await access(from).then(() => true, () => false);
  if (there) await cp(from, path.join(appDir, "reference"), { recursive: true });
  return there;
}

export type Workspace = {
  runId: string; root: string; appDir: string; dbName: string; databaseUrl: string;
  /** True when src/theme.ts was written from the Visual design tokens (--theme) before the agent starts. */
  themeWritten: boolean;
  /** Consulting and company packs: what the content files hold, as counts (never the words). */
  contentReport?: string;
};

/** Writes src/theme.ts from the tokens. Never throws: a wrong shape or a failed write means no file and a log line. */
export async function writeTheme(appDir: string, tokens: ThemeTokens | undefined, log: (line: string) => void = console.log): Promise<boolean> {
  if (!tokens) return false;
  const problem = themeTokensProblem(tokens);
  if (problem) { log(`    theme tokens not used: wrong shape (${problem})`); return false; }
  try {
    await mkdir(path.join(appDir, "src"), { recursive: true });
    await writeFile(path.join(appDir, "src", "theme.ts"), themeFile(tokens));
    return true;
  } catch (e) {
    log(`    theme tokens not used: could not write src/theme.ts (${e instanceof Error ? e.message : String(e)})`);
    return false;
  }
}

export async function createWorkspace(opts: {
  prompt: string; specsDir: string; brief: unknown; runsDir: string; skipDb?: boolean;
  /** The design brief written from the interview (APP-42), as markdown. Saved as specs/design-brief.md. */
  designBrief?: string;
  /** The Visual design tokens from the Builder (PR B). Written as src/theme.ts before the agent starts. */
  theme?: ThemeTokens;
  /** Consulting pack only: the owner's filled content template. Without it the site starts from the samples for the owner's role. */
  contentTemplate?: string;
  /** Files for the site's public/ folder, written by the Builder before the build (a company owner's pictures, public/site/...). */
  publicDir?: string;
}): Promise<Workspace> {
  const slug = opts.prompt.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "run";
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const runId = `${stamp}-${slug}`;
  const root = path.resolve(opts.runsDir, runId);
  const appDir = path.join(root, "app");
  await mkdir(appDir, { recursive: true });
  await cp(opts.specsDir, path.join(appDir, "specs"), { recursive: true });
  // Every site carries the Powered by Appnomics footer credit, the same for every pack (vertical-packs/credit.md).
  await copyCredit(opts.specsDir, appDir);
  await copyReference(opts.specsDir, appDir);
  await writeFile(path.join(appDir, "specs", "brief.json"), JSON.stringify(opts.brief, null, 2));
  if (opts.designBrief?.trim()) await writeFile(path.join(appDir, "specs", "design-brief.md"), opts.designBrief);
  const themeWritten = await writeTheme(appDir, opts.theme);
  // A consulting site's words are content files written by code, never by the agent (consulting/specs/content.md).
  let contentReport: string | undefined;
  if ((opts.brief as { site?: { kind?: string } } | null)?.site?.kind === "consulting") {
    const content = await writeContent({ appDir, packDir: path.dirname(path.resolve(opts.specsDir)), brief: opts.brief as never, template: opts.contentTemplate });
    contentReport = report(content);
  }
  // A company site's words are the company's own, copied from its site into content/company.json by code (company/specs/content.md).
  // Its look rules are the consulting pack's, copied into the run beside the company's own look.md.
  if (isCompanyBrief(opts.brief)) {
    contentReport = await writeCompanyContent(appDir, opts.brief);
    await copyLookBase(path.dirname(path.dirname(path.resolve(opts.specsDir))), appDir);
  }
  // The owner's pictures, already downloaded and checked by the Builder: content.images points at them by their public/ path.
  if (opts.publicDir) await cp(path.resolve(opts.publicDir), path.join(appDir, "public"), { recursive: true });

  const dbName = `run_${stamp}_${Math.random().toString(36).slice(2, 6)}`;
  const databaseUrl = `${config.dbBaseUrl}/${dbName}`;
  if (!opts.skipDb) await run("createdb", [dbName]);
  // A static site has no database and needs no variables.
  await writeFile(path.join(appDir, ".env"), opts.skipDb ? "" : `DATABASE_URL=${databaseUrl}\n`);

  const git = (...args: string[]) =>
    run("git", ["-C", appDir, "-c", "user.name=runner", "-c", "user.email=runner@appnomics.invalid", ...args]);
  await git("init", "-q");
  await writeFile(path.join(appDir, ".gitignore"), "node_modules\n.next\n.env\n.uploads\n");
  await git("add", "-A");
  await git("commit", "-q", "-m", "Specs and brief");
  return { runId, root, appDir, dbName: opts.skipDb ? "" : dbName, databaseUrl: opts.skipDb ? "" : databaseUrl, themeWritten, contentReport };
}
