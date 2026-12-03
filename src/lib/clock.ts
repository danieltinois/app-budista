export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Calendar day in the device's time zone, as "YYYY-MM-DD". */
export function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The local calendar day `days` before (negative) or after `date`. */
export function addLocalDays(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}
