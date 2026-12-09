// Usage:
//   npm run deploy -- runs/<run-folder> --name ksandra --email owner@example.com [--password "..."]
//   (a first deploy refuses to run if a Vercel project with that name already exists)
//   npm run deploy -- runs/<run-folder> --set-password "a new password" [--email owner@example.com]   (owner password on a deployed site)
//   npm run deploy -- runs/<run-folder> --redeploy [--skip-migrate]   (code or migration changes to a site already deployed)
//   npm run deploy -- runs/<run-folder> --add-database --email owner@example.com [--password "..."]   (stage two of a restaurant site: owner area + its own database, on a site that is already live)
//   npm run deploy -- runs/<run-folder> --name private-bayleaf-x7k2 --private   (a PRIVATE TEST: only a static site, only behind a login or password, see below)
// Needs VERCEL_TOKEN and NEON_API_KEY in the runner's environment (never in the app folder).
// Optional: VERCEL_SCOPE (team slug), NEON_ORG_ID, APP_DOMAIN (default appnomics.live), NEON_POOLED=0, RESEND_API_KEY and EMAIL_FROM (table request emails; set on the site when present).
// The app's own commands (migrate, seed, hash) run with a clean environment: no tokens.
import { spawn } from "node:child_process";
import { readFile, writeFile, readdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { isStaticRun } from "./kind.js";
import { checkProtected, protectProject } from "./private-deploy.js";
import { addAdmin } from "./add-admin.js";
import { checkPages } from "./consulting-content.js";
import { isCompanyBrief, readRunBrief } from "./company-content.js";
import { checkRun, formatResult } from "./company-check.js";

const secrets: string[] = [];
const redact = (s: string) => secrets.reduce((t, v) => (v ? t.split(v).join("***") : t), s);
const log = (s: string) => console.log(redact(s));

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}
const flag = (name: string) => process.argv.includes(`--${name}`);

function baseEnv(extra: Record<string, string> = {}): Record<string, string> {
  const env: Record<string, string> = { CI: "1" };
  for (const k of ["PATH", "HOME", "USER", "LANG", "TMPDIR", "NODE_PATH"]) if (process.env[k]) env[k] = process.env[k]!;
  return { ...env, ...extra };
}

function sh(cmd: string, args: string[], opts: { cwd: string; env: Record<string, string>; input?: string; timeoutMs?: number }): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: opts.cwd, env: opts.env });
    let out = "", err = "";
    const timer = setTimeout(() => { child.kill("SIGKILL"); reject(new Error(`${cmd} ${args[0]} timed out`)); }, opts.timeoutMs ?? 600_000);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => { clearTimeout(timer); reject(e); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(out);
      else {
        const clean = (t: string) => t.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").split(/\r|\n/).map((l) => l.trim()).filter(Boolean);
        const lines = [...clean(out), ...clean(err)].filter((l) => !/^\[?[⣾⣽⣻⢿⡿⣟⣯⣷]/.test(l)).slice(-30);
        reject(new Error(redact(`${cmd} ${args.slice(0, 3).join(" ")} failed (exit ${code}):\n${lines.join("\n")}`)));
      }
    });
    if (opts.input !== undefined) child.stdin.end(opts.input); else child.stdin.end();
  });
}

const NEON = process.env.NEON_API_URL ?? "https://console.neon.tech/api/v2";
const pooled = (uri: string) => (process.env.NEON_POOLED === "0" ? uri : uri.replace(/@([^.@/]+?)(-pooler)?\./, "@$1-pooler."));
const direct = (uri: string) => uri.replace("-pooler.", ".");

async function neonDirectUrl(state: { neonProjectId: string; neonDatabase?: string; neonRole?: string }): Promise<string> {
  if (!process.env.NEON_API_KEY) throw new Error("Set NEON_API_KEY (source ~/.appnomics/keys.env)");
  const q = new URLSearchParams({ database_name: state.neonDatabase ?? "neondb", role_name: state.neonRole ?? "neondb_owner" });
  const res = await fetch(`${NEON}/projects/${state.neonProjectId}/connection_uri?${q}`, {
    headers: { Authorization: `Bearer ${process.env.NEON_API_KEY}`, Accept: "application/json" },
  });
  const body = (await res.json()) as { uri?: string; message?: string };
  if (!res.ok || !body.uri) throw new Error(`Neon did not return the database address (${res.status}): ${body.message ?? "no address"}`);
  return direct(body.uri);
}

type NeonProject = { id: string; uri: string; database?: string; role?: string };

/** Creates the site's own Neon project. Used by a first deploy of a waitlist site and by --add-database. */
async function createNeonProject(name: string): Promise<NeonProject> {
  const res = await fetch(`${NEON}/projects`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.NEON_API_KEY}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ project: { name: `appnomics-${name}`, ...(process.env.NEON_ORG_ID ? { org_id: process.env.NEON_ORG_ID } : {}) } }),
  });
  const neon = (await res.json()) as { project?: { id: string }; connection_uris?: { connection_uri: string; connection_parameters?: { database?: string; role?: string } }[]; message?: string };
  const params = neon.connection_uris?.[0]?.connection_parameters;
  const uri = neon.connection_uris?.[0]?.connection_uri;
  if (!res.ok || !uri || !neon.project) throw new Error(`Neon did not create the project (${res.status}): ${neon.message ?? "no connection address returned"}`);
  secrets.push(uri, direct(uri), pooled(uri));
  return { id: neon.project.id, uri, database: params?.database, role: params?.role };
}

/** Best effort: removes a Neon project this run created, after a failure, so a retry starts clean. Returns whether it is gone. */
async function deleteNeonProject(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${NEON}/projects/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${process.env.NEON_API_KEY}`, Accept: "application/json" } });
    return res.ok;
  } catch { return false; }
}

/** The agent names its package.json scripts; the pack asks for fixed names, but builds have varied. Find the one that exists. */
async function pickScript(appDir: string, purpose: string, names: string[]): Promise<string> {
  let scripts: Record<string, string> = {};
  try { scripts = JSON.parse(await readFile(path.join(appDir, "package.json"), "utf8")).scripts ?? {}; } catch { /* handled below */ }
  const found = names.find((n) => typeof scripts[n] === "string");
  if (!found) throw new Error(`This app has no ${purpose} script in package.json (looked for: ${names.join(", ")}). Nothing was deployed. Its scripts are: ${Object.keys(scripts).join(", ") || "none"}.`);
  return found;
}

async function hasMigrations(appDir: string) {
  try { return (await readdir(path.join(appDir, "drizzle"))).some((f) => f.endsWith(".sql")); } catch { return false; }
}

async function migrate(appDir: string, directUrl: string, firstTime: boolean) {
  const env = baseEnv({ DATABASE_URL: directUrl });
  if (await hasMigrations(appDir)) {
    const script = await pickScript(appDir, "migration", ["db:migrate", "migrate"]);
    log(`  applying migrations (${script})`);
    await sh("npm", ["run", script], { cwd: appDir, env });
  } else if (firstTime) {
    log("  no migration files; this is a new empty database, so using drizzle-kit push");
    await sh("npx", ["drizzle-kit", "push", "--force"], { cwd: appDir, env });
  } else {
    throw new Error("No migration files and the database is not new: refusing to run push on a live database.");
  }
}

async function seed(appDir: string, directUrl: string) {
  let needsConfirm = false;
  for (const f of ["src/db/seed.ts", "scripts/seed.ts"]) {
    try { if ((await readFile(path.join(appDir, f), "utf8")).includes("--confirm")) needsConfirm = true; } catch { /* no such seed file */ }
  }
  const script = await pickScript(appDir, "seed", ["db:seed", "seed"]);
  const args = ["run", script, ...(needsConfirm ? ["--", "--confirm"] : [])];
  log(`  seeding (npm ${args.join(" ")})`);
  await sh("npm", args, { cwd: appDir, env: baseEnv({ DATABASE_URL: directUrl }) }); // never db:reset
}

/** The owner sign-in variables are named differently by different builds (ADMIN_* or OWNER_*). Use what the app's .env.example asks for. */
async function ownerVarNames(appDir: string): Promise<{ email: string; hash: string }> {
  let keys: string[] = [];
  try { keys = [...(await readFile(path.join(appDir, ".env.example"), "utf8")).matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]); } catch { /* no .env.example */ }
  return {
    email: keys.find((k) => /^(ADMIN|OWNER)_EMAIL$/.test(k)) ?? "ADMIN_EMAIL",
    hash: keys.find((k) => /^(ADMIN|OWNER)_PASSWORD_HASH$/.test(k)) ?? "ADMIN_PASSWORD_HASH",
  };
}

async function hashPassword(appDir: string, password: string): Promise<string> {
  // npm --silent hides its own "Missing script" message, so look for the script first and name the problem.
  const script = await pickScript(appDir, "hash-password", ["hash-password", "hash"]);
  const out = await sh("npm", ["run", "--silent", script, "--", password], { cwd: appDir, env: baseEnv() });
  // The pack asks for scrypt:<salt>:<hash>. One build used bcrypt ($2b$10$...), and its sign-in checks bcrypt, so accept both.
  const m = out.match(/scrypt:[0-9a-f]+:[0-9a-f]+|\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/);
  if (!m) throw new Error("The hash script printed no recognized hash (scrypt:<salt>:<hash> or bcrypt). Check scripts/hash-password.ts.");
  return m[0];
}

// Vercel (or Next at startup) expands $NAME inside environment values, which empties a bcrypt hash ($2b$10$...).
// A backslash keeps each $ literal. A scrypt hash has no $, so it passes through unchanged.
const forVercel = (hash: string) => hash.replace(/\$/g, "\\$");

const vercelEnv = () => baseEnv({ VERCEL_TOKEN: process.env.VERCEL_TOKEN! });
const scope = () => (process.env.VERCEL_SCOPE ? ["--scope", process.env.VERCEL_SCOPE] : []);

async function vercel(appDir: string, args: string[], input?: string) {
  return sh("npx", ["--yes", "vercel@latest", ...args, ...scope()], { cwd: appDir, env: vercelEnv(), input });
}

/** Point the folder at the site's own Vercel project. A rollback can delete .vercel, and deploying without it creates a new project named after the folder. */
async function relink(appDir: string, name: string | undefined) {
  if (!name) throw new Error("deploy.json has no project name, so the site cannot be redeployed safely.");
  await writeFile(path.join(appDir, "vercel.json"), JSON.stringify({ framework: "nextjs" }, null, 2));
  await vercel(appDir, ["link", "--yes", "--project", name]);
  const linked = JSON.parse(await readFile(path.join(appDir, ".vercel", "project.json"), "utf8")).projectName;
  if (linked !== name) throw new Error(`The folder is linked to "${linked}", not "${name}". Not deploying.`);
}

async function deployProd(appDir: string): Promise<string> {
  const out = await vercel(appDir, ["deploy", "--prod", "--yes"]);
  const url = out.trim().split("\n").filter((l) => l.startsWith("https://")).pop();
  if (!url) throw new Error("Vercel did not print a deployment address.");
  return url;
}

/** `slug` is the owner sign-in page name: a waitlist site uses sign-in, a restaurant site uses login. */
async function verify(siteUrl: string, staticSite = false, slug = "sign-in"): Promise<{ home: number; signIn: number; adminRedirects: boolean }> {
  const get = async (p: string, manual = false) => fetch(siteUrl + p, { redirect: manual ? "manual" : "follow" });
  for (let i = 0; i < Number(process.env.VERIFY_TRIES ?? 12); i++) {
    try {
      const home = await get("/");
      if (staticSite) { // no owner area on a static site: only the home page is checked
        if (home.status === 200) return { home: 200, signIn: 0, adminRedirects: false };
        throw new Error("not ready");
      }
      const signIn = await get(`/admin/${slug}`);
      const admin = await get("/admin", true);
      const adminRedirects = admin.status >= 300 && admin.status < 400 && (admin.headers.get("location") ?? "").includes(slug);
      if (home.status === 200) return { home: home.status, signIn: signIn.status, adminRedirects };
    } catch { /* domain may not be live yet */ }
    await new Promise((r) => setTimeout(r, Number(process.env.VERIFY_WAIT_MS ?? 5000)));
  }
  return { home: 0, signIn: 0, adminRedirects: false };
}

async function main() {
  const runDir = process.argv[2];
  if (!runDir || runDir.startsWith("--")) throw new Error("Usage: npm run deploy -- runs/<run-folder> --name <site> --email <owner email> [--password ...] | --redeploy");
  if (!process.env.VERCEL_TOKEN) throw new Error("Set VERCEL_TOKEN (source ~/.appnomics/keys.env)");
  secrets.push(process.env.VERCEL_TOKEN, process.env.NEON_API_KEY ?? "", process.env.ANTHROPIC_API_KEY ?? "");
  const root = path.resolve(runDir);
  const appDir = path.join(root, "app");
  const statePath = path.join(root, "deploy.json");

  // A brief marked as a private test was built from someone's public site before they agreed. It must not go online open to everyone.
  // The only way it goes online is `--private` on a first deploy of a static site: the project is created with protection switched on
  // BEFORE anything is deployed, and the deploy stops if that cannot be done. A site deployed that way (deploy.json says private) can be redeployed.
  // To publish it for everyone, the owner must agree and the mark must be cleared on purpose: "private_test": false in the run's brief.json and app/specs/brief.json,
  // on a run that was not deployed privately.
  const briefMark = await readFile(path.join(root, "brief.json"), "utf8").then((t) => JSON.parse(t)?.private_test === true, () => false);
  const deployedPrivately = await readFile(statePath, "utf8").then((t) => JSON.parse(t)?.private === true, () => false);
  const privateRun = flag("private");
  if (privateRun && !briefMark) throw new Error("--private is only for a run whose brief says private_test: true.");
  if (briefMark && !privateRun && !deployedPrivately) throw new Error("This run is a private test (its brief says private_test: true), so it will not be deployed. A private test can be deployed only with --private, behind a login or password. To publish for everyone, the owner must have agreed and private_test must be cleared on purpose (brief.json and app/specs/brief.json).");
  if (briefMark && !privateRun && deployedPrivately && arg("set-password") !== undefined) throw new Error("A private test has no owner password to set.");
  const domainBase = process.env.APP_DOMAIN ?? "appnomics.live";

  // ---- a company site is checked before anything is deployed: every sentence from the source or the content, no samples, no off blocks ----
  if (isCompanyBrief(await readRunBrief(appDir)) && arg("set-password") === undefined) {
    const built = await sh("npx", ["next", "build"], { cwd: appDir, env: baseEnv() }).then(() => true, () => false);
    const r = built ? await checkRun(appDir) : { ok: false, pages: 0, sentences: 0, microcopy: 0, problems: ["next build failed"] };
    log(formatResult(r));
    if (!r.ok) throw new Error("The company check failed, so nothing was deployed. Fix the pages (npm run change) and deploy again.");
  }

  // ---- set a new owner password on a deployed site ----
  const staticSite = await isStaticRun(root);
  if (arg("set-password") !== undefined) {
    const state = JSON.parse(await readFile(statePath, "utf8"));
    const restaurantAdmin = staticSite && Boolean(state.neonProjectId); // a restaurant site that has had its owner area added
    if (staticSite && !restaurantAdmin) throw new Error("This site has no owner area, so there is no password to set.");
    const pw = arg("set-password")!;
    if (pw.length < 10) throw new Error("--set-password needs at least 10 characters");
    secrets.push(pw);
    const hash = await hashPassword(appDir, pw);
    secrets.push(hash);
    log(`Setting a new owner password on ${state.host}`);
    const names = await ownerVarNames(appDir);
    await vercel(appDir, ["env", "add", names.hash, "production", "--force"], forVercel(hash));
    // --email also (re)sets the owner email, for a site deployed before the variable names were detected.
    if (arg("email")) await vercel(appDir, ["env", "add", names.email, "production", "--force"], arg("email")!);
    const deployUrl = await deployProd(appDir);
    const slug = restaurantAdmin ? "login" : "sign-in";
    const result = await verify(`https://${state.host}`, false, slug);
    await writeFile(statePath, JSON.stringify({ ...state, deployUrl, passwordSetAt: new Date().toISOString() }, null, 2));
    log(`\nDone. Sign in at https://${state.host}/admin/${slug}\n${JSON.stringify(result)}`);
    return;
  }

  // ---- redeploy: same site, new code or new migrations ----
  if (flag("redeploy")) {
    const state = JSON.parse(await readFile(statePath, "utf8"));
    log(`Redeploying ${state.host}`);
    const hasDb = Boolean(state.neonProjectId);
    if (staticSite && !hasDb) log("  static site: no migrations");
    else if (flag("skip-migrate")) log("  skipping migrations (--skip-migrate)");
    else {
      const url = await neonDirectUrl(state);
      secrets.push(url);
      await migrate(appDir, url, false);
    }
    await relink(appDir, state.name);
    const deployUrl = await deployProd(appDir);
    const result = await verify(`https://${state.host}`, staticSite && !hasDb, hasDb && staticSite ? "login" : "sign-in");
    await writeFile(statePath, JSON.stringify({ ...state, deployUrl, redeployedAt: new Date().toISOString() }, null, 2));
    log(`\nDone: https://${state.host}\n${JSON.stringify(result)}`);
    if (!state.private) {
      const pages = await checkPages(`https://${state.host}`, appDir);
      if (pages.checked) log(`Pages: ${pages.checked - pages.failed.length} of ${pages.checked} answer${pages.failed.length ? `; not answering: ${pages.failed.join(", ")}` : ""}`);
      if (pages.failed.length) throw new Error(`The site is deployed, but ${pages.failed.length} page${pages.failed.length > 1 ? "s do" : " does"} not answer: ${pages.failed.join(", ")}`);
    }
    return;
  }

  // ---- stage two of a restaurant site: the owner area and the site's own database ----
  // The public site is already live and is not touched until the very last step (the deploy). Any failure before that leaves it exactly as it was,
  // and the Neon project this run created is deleted so a retry starts clean.
  if (flag("add-database")) {
    if (!staticSite) throw new Error("--add-database is only for a restaurant site.");
    if (privateRun || deployedPrivately) throw new Error("A private test does not get an owner area.");
    if (!process.env.NEON_API_KEY) throw new Error("Set NEON_API_KEY (source ~/.appnomics/keys.env)");
    const state = JSON.parse(await readFile(statePath, "utf8"));
    if (state.neonProjectId) throw new Error(`${state.host} already has a database (Neon project ${state.neonProjectId}). Use --redeploy for code changes or --set-password for the owner password.`);
    if (!state.name || !state.host) throw new Error("deploy.json has no project name, so the owner area cannot be added safely.");
    const ownerEmail = arg("email") ?? "";
    if (!/^\S+@\S+\.\S+$/.test(ownerEmail)) throw new Error("--email must be the owner's email address");
    const generated = !arg("password") && !process.env.ADMIN_PASSWORD;
    const password = arg("password") ?? process.env.ADMIN_PASSWORD ?? randomBytes(12).toString("base64url");
    if (password.length < 10) throw new Error("The owner password needs at least 10 characters.");
    secrets.push(password, process.env.RESEND_API_KEY ?? "");
    const siteUrl = `https://${state.host}`;
    log(`Adding the owner area and a database to ${siteUrl}`);

    log("1/8 Adding the owner area files");
    await addAdmin(appDir);
    log("2/8 Installing the extra packages");
    await sh("npm", ["install", "--no-audit", "--no-fund"], { cwd: appDir, env: baseEnv() });
    log("3/8 Checking the site still builds");
    await sh("npm", ["run", "build"], { cwd: appDir, env: baseEnv({ NEXT_PUBLIC_SITE_URL: siteUrl }) });

    log("4/8 Creating the database on Neon");
    const project = await createNeonProject(state.name);
    log(`  project ${project.id}`);
    let live = false;
    try {
      log("5/8 Creating tables");
      await migrate(appDir, direct(project.uri), true);
      log("6/8 Hashing the owner password");
      const hash = await hashPassword(appDir, password);
      secrets.push(hash);
      log("7/8 Setting production settings");
      await relink(appDir, state.name);
      const names = await ownerVarNames(appDir);
      const vars: Record<string, string> = {
        DATABASE_URL: pooled(project.uri),
        [names.email]: ownerEmail,
        [names.hash]: forVercel(hash),
        SESSION_SECRET: randomBytes(32).toString("hex"),
        NEXT_PUBLIC_SITE_URL: siteUrl,
      };
      // Table request emails go through Resend. Without a key the requests are still saved and shown in the owner area.
      if (process.env.RESEND_API_KEY) vars.RESEND_API_KEY = process.env.RESEND_API_KEY;
      if (process.env.EMAIL_FROM) vars.EMAIL_FROM = process.env.EMAIL_FROM;
      for (const [k, v] of Object.entries(vars)) await vercel(appDir, ["env", "add", k, "production", "--force"], v);
      if (!vars.RESEND_API_KEY) log("  NOTE: RESEND_API_KEY is not set on the runner, so table requests are saved in the owner area but not emailed.");
      log("8/8 Deploying to production (the build runs on Vercel; this takes a few minutes)");
      const deployUrl = await deployProd(appDir);
      // From here the live site uses this database, so it must not be deleted, whatever the checks say.
      live = true;
      await writeFile(statePath, JSON.stringify({ ...state, neonProjectId: project.id, neonDatabase: project.database, neonRole: project.role, deployUrl, adminAddedAt: new Date().toISOString() }, null, 2));
      const result = await verify(siteUrl, false, "login");
      if (result.home !== 200 || result.signIn !== 200) throw new Error(`The new version is deployed, but the site did not answer as expected (home ${result.home}, owner sign-in page ${result.signIn}). The database was kept. Check ${siteUrl} and ${siteUrl}/admin/login.`);
      log(`\nAdmin: ${siteUrl}/admin/login\nChecks: home ${result.home}, sign-in page ${result.signIn}, /admin sends visitors to sign-in: ${result.adminRedirects}`);
      console.log(`Owner sign-in: ${ownerEmail}${generated ? `\nGenerated password (shown once, save it): ${password}` : " (the password you gave)"}`); // printed raw on purpose
    } catch (e) {
      if (live) log(`\nThe owner area is deployed with database ${project.id}, but a check failed. Nothing was removed.`);
      else {
        const gone = await deleteNeonProject(project.id);
        log(`\nFAILED. The live site was not changed. ${gone ? "The new database was removed, so a retry starts clean." : `Delete Neon project ${project.id} in the Neon console before you retry.`}`);
      }
      throw e;
    }
    return;
  }

  // ---- first deploy ----
  if (!staticSite && !process.env.NEON_API_KEY) throw new Error("Set NEON_API_KEY (source ~/.appnomics/keys.env)");
  const name = arg("name") ?? "";
  const email = arg("email") ?? "";
  if (!/^[a-z0-9-]{3,40}$/.test(name)) throw new Error("--name must be 3 to 40 lowercase letters, numbers or dashes (it becomes name." + domainBase + ")");
  if (!staticSite && !/^\S+@\S+\.\S+$/.test(email)) throw new Error("--email must be the owner's email address");
  const already = await readFile(statePath).then(() => true, () => false);
  if (already) throw new Error(`${statePath} exists: this site was deployed already. Use --redeploy.`);

  // `vercel link --project <name>` attaches to an existing project with that name, and the steps after it
  // overwrite its production settings and deploy over it. A first deploy must only ever create a new project.
  const scopeQuery = process.env.VERCEL_SCOPE ? `?slug=${encodeURIComponent(process.env.VERCEL_SCOPE)}` : "";
  const exists = await fetch(`https://api.vercel.com/v9/projects/${encodeURIComponent(name)}${scopeQuery}`, {
    headers: { Authorization: `Bearer ${process.env.VERCEL_TOKEN}` },
  });
  if (exists.status === 200) throw new Error(`A Vercel project named "${name}" already exists in this account. Nothing was changed. Pick another --name; this script only creates new projects and never reuses one.`);
  if (exists.status !== 404) throw new Error(`Could not check whether the Vercel project "${name}" exists (HTTP ${exists.status}). Nothing was changed. Check VERCEL_TOKEN and VERCEL_SCOPE and try again.`);


  if (privateRun) {
    if (!staticSite) throw new Error("--private is only for static sites (a restaurant or a product showcase).");
    if (!/^private-[a-z0-9-]{3,33}$/.test(name)) throw new Error("A private test's --name must start with private- (for example private-bayleaf-x7k2).");
  }

  if (staticSite) {
    // A static site: no database, no owner password, no environment variables except the public address.
    const host = `${name}.${domainBase}`;
    const siteUrl = `https://${host}`;
    log(`Deploying ${root} to ${siteUrl} (static site)`);
    log("[1/4] Linking the Vercel project");
    await writeFile(path.join(appDir, "vercel.json"), JSON.stringify({ framework: "nextjs" }, null, 2));
    await vercel(appDir, ["link", "--yes", "--project", name]);
    let protection: string | undefined;
    if (privateRun) {
      log("  private test: switching protection on before anything is deployed");
      protection = await protectProject(name);
      log(`  protection is on (${protection})`);
    }
    log("[2/4] Setting the public address");
    await vercel(appDir, ["env", "add", "NEXT_PUBLIC_SITE_URL", "production", "--force"], siteUrl);
    log("[3/4] Deploying to production (the build runs on Vercel)");
    const deployUrl = await deployProd(appDir);
    log("[4/4] Adding the address and checking the site");
    try { await vercel(appDir, ["domains", "add", host, name]); }
    catch { await vercel(appDir, ["alias", "set", deployUrl, host]); }
    if (privateRun) {
      const gate = await checkProtected(siteUrl);
      await writeFile(statePath, JSON.stringify({ name, host, static: true, private: true, protection, deployUrl, deployedAt: new Date().toISOString() }, null, 2));
      if (!gate.protectedOk) throw new Error(`The private test is deployed at ${siteUrl} but a visitor who is not signed in got HTTP ${gate.status}, not a login. Take it down now: vercel project rm ${name}`);
      log(`\nPrivate test (protected: ${protection}, a visitor who is not signed in gets HTTP ${gate.status}): ${siteUrl}\nOpen it after signing in. Remove it when done: vercel project rm ${name}`);
      return;
    }
    const result = await verify(siteUrl, true);
    await writeFile(statePath, JSON.stringify({ name, host, static: true, deployUrl, deployedAt: new Date().toISOString() }, null, 2));
    log(`\nLive: ${siteUrl}\nChecks: home ${result.home}`);
    const pages = await checkPages(siteUrl, appDir);
    if (pages.checked) log(`Pages: ${pages.checked - pages.failed.length} of ${pages.checked} answer${pages.failed.length ? `; not answering: ${pages.failed.join(", ")}` : ""}`);
    if (pages.failed.length) throw new Error(`The site is live, but ${pages.failed.length} page${pages.failed.length > 1 ? "s do" : " does"} not answer: ${pages.failed.join(", ")}`);
    // A company site has no samples: its words are the company's own, checked before the deploy.
    if (!isCompanyBrief(await readRunBrief(appDir))) log("Sample content (testimonials, pricing, images, links with no page) is labeled Sample; the owner reviews it before sharing.");
    return;
  }

  const generated = !arg("password") && !process.env.ADMIN_PASSWORD;
  const password = arg("password") ?? process.env.ADMIN_PASSWORD ?? randomBytes(12).toString("base64url");
  secrets.push(password);
  const host = `${name}.${domainBase}`;
  const siteUrl = `https://${host}`;
  log(`Deploying ${root} to ${siteUrl}`);

  log("1/7 Creating the database on Neon");
  const created = await createNeonProject(name);
  const neon = { project: { id: created.id } };
  const uri = created.uri;
  const neonParams = { database: created.database, role: created.role };
  log(`  project ${created.id}`);

  try {
    log("2/7 Creating tables and sample content");
    await migrate(appDir, direct(uri), true);
    await seed(appDir, direct(uri));

    log("3/7 Hashing the owner password");
    const hash = await hashPassword(appDir, password);
    secrets.push(hash);

    log("4/7 Linking the Vercel project");
    await writeFile(path.join(appDir, "vercel.json"), JSON.stringify({ framework: "nextjs" }, null, 2));
    await vercel(appDir, ["link", "--yes", "--project", name]);

    log("5/7 Setting production settings");
    const names = await ownerVarNames(appDir);
    const vars: Record<string, string> = {
      DATABASE_URL: pooled(uri),
      [names.email]: email,
      [names.hash]: forVercel(hash),
      SESSION_SECRET: randomBytes(32).toString("hex"),
      NEXT_PUBLIC_SITE_URL: siteUrl,
    };
    // The owner gets an email per signup through Resend. Without a key the signups are still saved and shown in the owner area.
    if (process.env.RESEND_API_KEY) { vars.RESEND_API_KEY = process.env.RESEND_API_KEY; secrets.push(process.env.RESEND_API_KEY); }
    if (process.env.EMAIL_FROM) vars.EMAIL_FROM = process.env.EMAIL_FROM;
    if (!vars.RESEND_API_KEY) log("  NOTE: RESEND_API_KEY is not set on the runner, so signups are saved in the owner area but not emailed.");
    // Some builds also read the public address as SITE_URL (links, sitemap). Set it when the app asks for it.
    try {
      if (/^SITE_URL=/m.test(await readFile(path.join(appDir, ".env.example"), "utf8"))) vars.SITE_URL = siteUrl;
    } catch { /* no .env.example */ }
    for (const [k, v] of Object.entries(vars)) await vercel(appDir, ["env", "add", k, "production", "--force"], v);
    try {
      const example = await readFile(path.join(appDir, ".env.example"), "utf8");
      const wanted = [...example.matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]);
      const missing = wanted.filter((k) => !(k in vars) && !["BLOB_READ_WRITE_TOKEN", "FAULT_INJECTION"].includes(k));
      if (missing.length) log(`  NOTE: .env.example also lists ${missing.join(", ")}; not set by this script.`);
    } catch { /* no .env.example */ }

    log("6/7 Deploying to production (the build runs on Vercel; this takes a few minutes)");
    const deployUrl = await deployProd(appDir);

    log("7/7 Adding the address and checking the site");
    try { await vercel(appDir, ["domains", "add", host, name]); }
    catch { await vercel(appDir, ["alias", "set", deployUrl, host]); }
    const result = await verify(siteUrl);

    await writeFile(statePath, JSON.stringify({ name, host, neonProjectId: neon.project.id, neonDatabase: neonParams?.database, neonRole: neonParams?.role, deployUrl, deployedAt: new Date().toISOString() }, null, 2));
    log(`\nLive: ${siteUrl}\nChecks: home ${result.home}, sign-in page ${result.signIn}, /admin sends visitors to sign-in: ${result.adminRedirects}`);
    console.log(`Owner sign-in: ${email}${generated ? `\nGenerated password (shown once, save it): ${password}` : " (the password you gave)"}`); // printed raw on purpose
    log("Sample signups were seeded and are labeled as samples; delete them in the owner area before real use.");
    log("Image uploads need a Blob store: add one in the Vercel dashboard (Storage, Public), connect it to this project, then redeploy.");
  } catch (e) {
    log(`\nFAILED after creating Neon project ${neon.project.id}. Delete it in the Neon console if you do not retry.`);
    throw e;
  }
}

main().catch((e) => { console.error(redact(e instanceof Error ? e.message : String(e))); process.exit(1); });
