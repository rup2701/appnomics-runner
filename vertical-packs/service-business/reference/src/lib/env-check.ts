export const REQUIRED_ENV = ["DATABASE_URL", "ADMIN_EMAIL", "ADMIN_PASSWORD_HASH", "SESSION_SECRET"] as const;

/** Returns the names of required settings that are missing or empty. */
export function missingEnv(env: Record<string, string | undefined>): string[] {
  return REQUIRED_ENV.filter((name) => !env[name] || !String(env[name]).trim());
}

export function envProblemMessage(missing: string[]): string | null {
  if (missing.length === 0) return null;
  return (
    `The site cannot start because ${missing.length === 1 ? "this setting is" : "these settings are"} missing: ` +
    `${missing.join(", ")}. Add ${missing.length === 1 ? "it" : "them"} to the environment (see .env.example) and start again.`
  );
}
