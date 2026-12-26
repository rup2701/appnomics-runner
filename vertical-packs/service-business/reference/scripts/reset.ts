import "./load-env";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { seed } from "@/seed/run";

// Development and test only: empties every table and seeds the brief again.
async function main() {
  await db.execute(
    sql`TRUNCATE visits, customers, business, entry_events, entries, form_fields, intakes, services, images, blocks, site, sessions, rate_events, problems, todos RESTART IDENTITY CASCADE`,
  );
  await seed(db);
  console.log("Database reset and seeded.");
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
