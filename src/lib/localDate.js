/**
 * Formats a Date to "YYYY-MM-DD" using LOCAL time (no UTC conversion).
 * Use this instead of `new Date().toISOString().split("T")[0]`,
 * which shifts the date forward in negative-UTC-offset timezones
 * (e.g. after ~5pm Mountain Time, toISOString() returns tomorrow's date).
 */
export function localDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Parses a "YYYY-MM-DD" string into a Date at LOCAL midnight.
 * `new Date("2026-07-18")` parses as UTC midnight, which shifts
 * the date backward in negative-UTC-offset timezones.
 */
export function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}