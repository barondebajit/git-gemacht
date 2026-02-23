const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function toISODate(value: Date): string {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromISODate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function addDays(iso_date: string, days: number): string {
  const next = fromISODate(iso_date);
  next.setTime(next.getTime() + days * MS_PER_DAY);
  return toISODate(next);
}

export function tomorrowISO(from_date: string = todayISO()): string {
  return addDays(from_date, 1);
}

export function isOnOrBefore(left_iso: string, right_iso: string): boolean {
  return fromISODate(left_iso).getTime() <= fromISODate(right_iso).getTime();
}

export function isBefore(left_iso: string, right_iso: string): boolean {
  return fromISODate(left_iso).getTime() < fromISODate(right_iso).getTime();
}

export function daysBetween(start_iso: string, end_iso: string): number {
  const start = fromISODate(start_iso).getTime();
  const end = fromISODate(end_iso).getTime();
  return Math.floor((end - start) / MS_PER_DAY);
}

export function eachDateInRange(start_iso: string, end_iso: string): string[] {
  const total_days = daysBetween(start_iso, end_iso);
  const dates: string[] = [];
  for (let i = 0; i <= total_days; i += 1) {
    dates.push(addDays(start_iso, i));
  }
  return dates;
}

export function getLastNDates(n: number, end_iso: string = todayISO()): string[] {
  const start_iso = addDays(end_iso, -(n - 1));
  return eachDateInRange(start_iso, end_iso);
}

export function humanDate(iso_date: string): string {
  const date = fromISODate(iso_date);
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

export function monthLabel(iso_date: string): string {
  const date = fromISODate(iso_date);
  return date.toLocaleDateString(undefined, { month: "short" });
}

export function weekday(iso_date: string): number {
  return fromISODate(iso_date).getDay();
}

export function weekIndexFromStart(start_iso: string, day_iso: string): number {
  const offset = daysBetween(start_iso, day_iso);
  return Math.floor((offset + weekday(start_iso)) / 7);
}
