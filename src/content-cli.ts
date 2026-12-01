// Usage: npm run content -- runs/<run-folder> --template briefs/consulting-name/content.md [--publish]
// Consulting pack only. Turns the owner's filled content template into the site's content files (samples fill the rest),
// checks the site still builds, and commits. With --publish it then redeploys the site. No model is called.
// It prints counts only, never the owner's words; content/review.json in the site lists samples, links not set and claims to confirm.
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { report, writeContent } from "./consulting-content.js";

const exec = promisify(execFile);
const arg = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };

async function main() {
  const runDir = process.argv[2];
  const templatePath = arg("template");
  if (!runDir || runDir.startsWith("--") || !templatePath) throw new Error("Usage: npm run content -- runs/<run-folder> --template path/to/content.md [--publish]");
  const root = path.resolve(runDir);
  const appDir = path.join(root, "app");
  const brief = JSON.parse(await readFile(path.join(appDir, "specs", "brief.json"), "utf8"));
  if (brief?.site?.kind !== "consulting") throw new Error("This run is not a consulting site: its brief's site.kind is not consulting.");
  const packDir = path.resolve(import.meta.dirname, "..", "vertical-packs", "consulting");

  console.log("1/3 Writing the content files from your template (samples fill what you left empty)");
  const content = await writeContent({ appDir, packDir, brief, template: await readFile(path.resolve(templatePath), "utf8") });
  console.log(report(content).replace(/^/gm, "    "));

  console.log("2/3 Checking the site still builds");
  try {
    await exec("npx", ["next", "build"], { cwd: appDir, timeout: 600_000, maxBuffer: 20_000_000 });
  } catch (e) {
    const out = (e as { stdout?: string; stderr?: string }).stderr || (e as { stdout?: string }).stdout || String(e);
    throw new Error(`The site does not build with this content. Nothing was published. The build said:\n${out.split("\n").slice(-25).join("\n")}`);
  }
  const git = (...a: string[]) => exec("git", ["-C", appDir, "-c", "user.name=runner", "-c", "user.email=runner@appnomics.invalid", ...a]);
  await git("add", "-A", "content");
  const changed = await git("diff", "--cached", "--quiet").then(() => false, () => true);
  if (changed) await git("commit", "-q", "-m", "Content from the owner template");
  console.log(`    ${changed ? "content committed" : "no change from the last content"}`);

  if (!process.argv.includes("--publish")) {
    console.log(`3/3 Not published. To see it: cd ${appDir} && npm run dev. To publish: add --publish.`);
    return;
  }
  console.log("3/3 Publishing (the deploy script redeploys the site and checks every page)");
  const deploy = await exec("npx", ["tsx", path.resolve(import.meta.dirname, "deploy.ts"), root, "--redeploy"], { maxBuffer: 20_000_000 }).catch((e) => e);
  process.stdout.write(deploy.stdout ?? "");
  if (deploy instanceof Error) throw new Error(`The publish failed:\n${(deploy as { stderr?: string }).stderr ?? deploy.message}`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
