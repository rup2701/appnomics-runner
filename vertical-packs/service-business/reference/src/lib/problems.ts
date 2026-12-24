import { db } from "@/db";
import { problems } from "@/db/schema";

/** Records a failure for the owner's "Recent problems" list. Never throws. */
export async function logProblem(kind: string, message: string): Promise<void> {
  console.error(`[problem:${kind}] ${message}`);
  try {
    await db.insert(problems).values({ kind, message: message.slice(0, 1000) });
  } catch (e) {
    console.error("[problem] could not record the problem", e);
  }
}
