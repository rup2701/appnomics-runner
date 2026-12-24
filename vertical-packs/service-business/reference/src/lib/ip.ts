/** The first forwarded address, else the real-ip header, else "unknown". */
export function clientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const real = headers.get("x-real-ip");
  if (real) return real.trim().slice(0, 64);
  return "unknown";
}
