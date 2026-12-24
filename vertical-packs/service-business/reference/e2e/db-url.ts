export function e2eDatabaseUrl(base: string): string {
  const u = new URL(base);
  if (!u.pathname.endsWith("_e2e")) u.pathname += "_e2e";
  return u.toString();
}
