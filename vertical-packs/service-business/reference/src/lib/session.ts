import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, lt } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";

export const SESSION_COOKIE = "owner_session";
const SESSION_DAYS = 14;

function sessionId(token: string): string {
  return createHash("sha256")
    .update(`${process.env.SESSION_SECRET ?? ""}:${token}`)
    .digest("hex");
}

export async function createSession(): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ id: sessionId(token), expiresAt });
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.E2E_INSECURE_COOKIES !== "1",
    path: "/",
    expires: expiresAt,
  });
}

export async function isOwner(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const rows = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(and(eq(sessions.id, sessionId(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return rows.length > 0;
}

/** For pages and server actions: sends a visitor without a session to sign-in. */
export async function requireOwner(): Promise<void> {
  if (!(await isOwner())) redirect("/admin/sign-in");
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sessionId(token)));
  jar.delete(SESSION_COOKIE);
}
