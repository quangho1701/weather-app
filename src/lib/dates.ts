import { rangeSchema } from "./validation";

const DAY = 86_400_000;
export const EARLIEST_DATE = "1940-01-01";
export function addDays(date: string, count: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + count * DAY).toISOString().slice(0, 10);
}
export function localToday(timezone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export function dateBounds(today: string) {
  return { earliest: EARLIEST_DATE, latest: addDays(today, 6), maxDays: 31, defaultStart: today, defaultEnd: addDays(today, 4) };
}
export function datesBetween(start: string, end: string) {
  const days: string[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  return days;
}
export function validateRange(input: unknown, today: string) {
  const range = rangeSchema.parse(input);
  const count = (Date.parse(`${range.endDate}T00:00:00Z`) - Date.parse(`${range.startDate}T00:00:00Z`)) / DAY + 1;
  if (range.startDate < EARLIEST_DATE || range.endDate > addDays(today, 6) || count > 31) {
    return { valid: false as const, message: `Choose at most 31 days between ${EARLIEST_DATE} and ${addDays(today, 6)}.` };
  }
  return { valid: true as const, ...range };
}
export function splitRange(startDate: string, endDate: string, today: string) {
  const cutoff = addDays(today, -7);
  const segments: { startDate: string; endDate: string; archive: boolean }[] = [];
  if (startDate <= cutoff) segments.push({ startDate, endDate: endDate < cutoff ? endDate : cutoff, archive: true });
  if (endDate > cutoff) segments.push({ startDate: startDate > cutoff ? startDate : addDays(cutoff, 1), endDate, archive: false });
  return segments;
}
