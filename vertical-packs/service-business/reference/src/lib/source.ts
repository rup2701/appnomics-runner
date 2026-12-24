/** Trim, lower-case, keep letters, numbers, dash and underscore, cut at 60. Empty means "direct". */
export function cleanSource(raw: unknown): string {
  if (typeof raw !== "string") return "direct";
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 60);
  return cleaned || "direct";
}
