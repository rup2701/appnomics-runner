// Days as "2026-12-28", in the business's own time zone. Pure functions, shared by the owner pages and their actions.
import { TIME_ZONE } from "./time";

export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());

const at = (day: string) => new Date(`${day}T12:00:00Z`);

export function addDays(day: string, n: number): string {
  const d = at(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** The first weekday that is at least n days away. */
export function weekdayFrom(day: string, n: number): string {
  let d = addDays(day, n);
  while ([0, 6].includes(at(d).getUTCDay())) d = addDays(d, 1);
  return d;
}

/** A real day written as year-month-day. "2026-02-30" is not one. */
export function isDay(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(at(s).getTime()) && at(s).toISOString().slice(0, 10) === s;
}

export const isTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/** "Monday, December 28", with the year only when it is another one. */
export function fmtDay(day: string, now = today()): string {
  return at(day).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC", ...(day.slice(0, 4) !== now.slice(0, 4) ? { year: "numeric" } : {}) });
}

export function dayName(day: string, now = today()): string {
  return day === now ? "Today" : day === addDays(now, 1) ? "Tomorrow" : fmtDay(day, now);
}

export function fmtTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
