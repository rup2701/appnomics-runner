import "./load-env";
import { db, pool } from "@/db";
import { seed } from "@/seed/run";

async function main() {
  const { created } = await seed(db);
  console.log(created ? "Seeded the site from the brief, with sample entries." : "Already seeded; nothing changed.");
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
