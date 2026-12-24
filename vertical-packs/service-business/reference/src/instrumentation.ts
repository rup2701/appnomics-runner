import { envProblemMessage, missingEnv } from "@/lib/env-check";

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const message = envProblemMessage(missingEnv(process.env));
  if (message) {
    console.error(`\n[startup] ${message}\n`);
    throw new Error(message);
  }
}
