import { PLATFORM_TIME_ZONE, PLATFORM_UTC_OFFSET } from "./constants";

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: PLATFORM_TIME_ZONE, ...o });
const dateF = fmt({ day: "numeric", month: "short", year: "numeric" });
const dateTimeF = fmt({ day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const shortF = fmt({ day: "numeric", month: "short" });
const timeF = fmt({ hour: "2-digit", minute: "2-digit" });
const isoDayF = new Intl.DateTimeFormat("en-CA", { timeZone: PLATFORM_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

type D = Date | string;
const d = (v: D) => (typeof v === "string" ? new Date(v) : v);

export const formatDate = (v: D) => dateF.format(d(v));
export const formatDateTime = (v: D) => dateTimeF.format(d(v));
export const formatShort = (v: D) => shortF.format(d(v));
export const formatTime = (v: D) => timeF.format(d(v));
/** yyyy-mm-dd in the platform time zone */
export const dayKey = (v: D) => isoDayF.format(d(v));

/** Value for <input type="datetime-local">, always in the platform time zone. */
export const toLocalInput = (v: D) => `${dayKey(v)}T${timeF.format(d(v))}`;
export const fromLocalInput = (v: string) => new Date(`${v}:00${PLATFORM_UTC_OFFSET}`);

export const startOfPlatformDay = (v: D) => new Date(`${dayKey(v)}T00:00:00${PLATFORM_UTC_OFFSET}`);

/** Calendar nights between two instants; a same-day service counts as 0 nights. */
export function nights(start: D, end: D): number {
  return Math.round((startOfPlatformDay(end).getTime() - startOfPlatformDay(start).getTime()) / 86_400_000);
}

export function durationLabel(start: D, end: D): string {
  const n = nights(start, end);
  if (n > 0) return `${n} ${n === 1 ? "night" : "nights"}`;
  const hours = Math.max(1, Math.round((d(end).getTime() - d(start).getTime()) / 3_600_000));
  return `${hours} ${hours === 1 ? "hour" : "hours"}`;
}

export const refCode = (prefix: "RQ" | "BK" | "SE", id: string) => `${prefix}-${id.slice(0, 8).toUpperCase()}`;
