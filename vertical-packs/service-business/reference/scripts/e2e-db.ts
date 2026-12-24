import "./load-env";
import { execFileSync } from "node:child_process";
import { Client } from "pg";
import { e2eDatabaseUrl } from "../e2e/db-url";

// The browser tests get a database of their own, so they never touch the site's entries.
async function main() {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("DATABASE_URL is missing.");
  const url = e2eDatabaseUrl(base);
  const name = new URL(url).pathname.slice(1);
  const admin = new URL(base);
  admin.pathname = "/template1";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  const { rowCount } = await client.query("select 1 from pg_database where datname = $1", [name]);
  if (!rowCount) await client.query(`create database "${name.replace(/"/g, "")}"`);
  await client.end();
  const env = { ...process.env, DATABASE_URL: url };
  for (const s of ["db:migrate", "db:reset"]) execFileSync("npm", ["run", s], { env, stdio: "inherit" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
