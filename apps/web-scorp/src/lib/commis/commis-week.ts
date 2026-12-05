/** Semaine lun–dim en Europe/Paris. weekStart = lundi (YYYY-MM-DD). */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseWeekStart(weekStart: string): { y: number; m: number; d: number } | null {
  const m = DATE_RE.exec(weekStart);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return { y, m: mo, d };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatIsoDate(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/** Instant UTC correspondant à minuit civil ce jour-là à Paris. */
export function parisMidnightUtc(weekStart: string): Date {
  const p = parseWeekStart(weekStart);
  if (!p) throw new Error("invalid weekStart");
  const target = `${formatIsoDate(p.y, p.m, p.d)}T00:00:00`;
  const anchor = new Date(Date.UTC(p.y, p.m - 1, p.d, 12, 0, 0));
  for (let h = -14; h <= 14; h++) {
    const cand = new Date(anchor.getTime() + h * 3_600_000);
    const inParis = cand.toLocaleString("sv-SE", { timeZone: "Europe/Paris" }).replace(" ", "T");
    if (inParis === target) return cand;
  }
  throw new Error("paris midnight not found");
}

export function addCalendarDaysIso(iso: string, days: number): string {
  const p = parseWeekStart(iso);
  if (!p) throw new Error("invalid iso");
  const dt = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
  return formatIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function commisWeekRangeUtc(weekStart: string): { gte: Date; lt: Date } {
  const gte = parisMidnightUtc(weekStart);
  const nextMonday = addCalendarDaysIso(weekStart, 7);
  const lt = parisMidnightUtc(nextMonday);
  return { gte, lt };
}

export function mondayOfWeekParis(reference: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(reference);
  const y = Number(parts.find((x) => x.type === "year")?.value);
  const m = Number(parts.find((x) => x.type === "month")?.value);
  const d = Number(parts.find((x) => x.type === "day")?.value);
  const weekday = parts.find((x) => x.type === "weekday")?.value ?? "Mon";
  const order = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const idx = order.indexOf(weekday);
  const offsetToMonday = idx === 0 ? -6 : 1 - idx;
  return addCalendarDaysIso(formatIsoDate(y, m, d), offsetToMonday);
}

export function formatWeekLabelFr(weekStart: string): string {
  const end = addCalendarDaysIso(weekStart, 6);
  const startFmt = weekStart.split("-").reverse().join("/");
  const endFmt = end.split("-").reverse().join("/");
  return `Semaine du ${startFmt} au ${endFmt}`;
}

/** Jour calendaire YYYY-MM-DD en Europe/Paris pour un instant donné. */
export function parisCalendarDayIso(reference: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(reference);
  const y = Number(parts.find((x) => x.type === "year")?.value);
  const m = Number(parts.find((x) => x.type === "month")?.value);
  const d = Number(parts.find((x) => x.type === "day")?.value);
  return formatIsoDate(y, m, d);
}

/** Bornes [début, fin) du jour civil Paris en UTC. */
export function parisDayRangeUtc(reference: Date): { gte: Date; lt: Date } {
  const iso = parisCalendarDayIso(reference);
  const gte = parisMidnightUtc(iso);
  const lt = parisMidnightUtc(addCalendarDaysIso(iso, 1));
  return { gte, lt };
}