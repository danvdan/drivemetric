/**
 * Local YYYY-MM-DD for a timezone, avoiding the UTC-midnight shift that
 * `new Date().toISOString().split("T")[0]` introduces in negative-UTC-offset
 * timezones (e.g. after ~5pm Mountain, toISOString() returns tomorrow).
 *
 * Used by backend functions (Deno) where there is no browser local time.
 * Frontend code should use src/lib/localDate.js instead.
 */
export function localDateString(timeZone: string = "America/Edmonton", date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "1970";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}