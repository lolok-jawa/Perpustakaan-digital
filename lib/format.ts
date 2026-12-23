export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const FINE_PER_DAY = 1000;
export const FINE_LOST = 100000;
export const FINE_DAMAGED_MIN = 25000;
export const FINE_DAMAGED = 25000;
export const LOAN_DAYS = 5;
export const MIN_LIBRARY_STOCK = 1;
export const MAX_ACTIVE_LOANS = 3;

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function toDate(input: string | Date): Date {
  if (input instanceof Date) return input;
  const hasZone = /Z$|[+-]\d{2}:?\d{2}$/.test(input);
  return new Date(hasZone ? input : `${input.replace(" ", "T")}Z`);
}

const dateShortFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function formatDateShort(input: string | Date): string {
  const date = toDate(input);
  if (Number.isNaN(date.getTime())) return "-";
  return dateShortFmt.format(date);
}

export function formatDateLong(input: string | Date): string {
  const date = toDate(input);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function formatRupiah(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.max(0, Math.round(amount)))}`;
}

export function sameDayWib(a: string | Date, b: string | Date): boolean {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Jakarta",
  });
  return fmt.format(toDate(a)) === fmt.format(toDate(b));
}

/** "hari ini" when same WIB day, otherwise short date. */
export function dayLabel(input: string | Date, now = new Date()): string {
  return sameDayWib(input, now) ? "hari ini" : formatDateShort(input);
}

/**
 * Next pickup deadline at 17.00 WIB.
 * If it is already past 17.00 WIB, the deadline rolls to tomorrow 17.00 WIB.
 */
export function nextPickupDeadline(from = new Date()): Date {
  const wib = new Date(from.getTime() + WIB_OFFSET_MS);
  const y = wib.getUTCFullYear();
  const m = wib.getUTCMonth();
  const d = wib.getUTCDate();
  let deadline = Date.UTC(y, m, d, 17, 0, 0) - WIB_OFFSET_MS;
  if (deadline <= from.getTime()) deadline += DAY_MS;
  return new Date(deadline);
}

/** Whole days late; at least 1 when past due. */
export function lateDays(dueAt: string | Date, nowMs = Date.now()): number {
  const due = toDate(dueAt).getTime();
  if (nowMs <= due) return 0;
  return Math.max(1, Math.floor((nowMs - due) / DAY_MS));
}

export function isPastDue(dueAt: string | Date, nowMs = Date.now()): boolean {
  return nowMs > toDate(dueAt).getTime();
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function hoursFromNow(hours: number, from = new Date()): string {
  return new Date(from.getTime() + hours * 60 * 60 * 1000).toISOString();
}
