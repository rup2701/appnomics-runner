import { and, count, eq, gt, lt } from "drizzle-orm";
import { db } from "@/db";
import { rateEvents } from "@/db/schema";

export const TEN_MINUTES = 10 * 60 * 1000;

export async function recentCount(bucket: string, key: string, windowMs = TEN_MINUTES): Promise<number> {
  const since = new Date(Date.now() - windowMs);
  const [row] = await db
    .select({ n: count() })
    .from(rateEvents)
    .where(and(eq(rateEvents.bucket, bucket), eq(rateEvents.key, key), gt(rateEvents.createdAt, since)));
  return Number(row?.n ?? 0);
}

export async function record(bucket: string, key: string): Promise<void> {
  await db.insert(rateEvents).values({ bucket, key });
  // keep the table small
  if (Math.random() < 0.05) {
    await db.delete(rateEvents).where(lt(rateEvents.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)));
  }
}

export async function clearBucket(bucket: string, key: string): Promise<void> {
  await db.delete(rateEvents).where(and(eq(rateEvents.bucket, bucket), eq(rateEvents.key, key)));
}
