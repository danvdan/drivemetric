const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// All YYYY-MM-DD dates in [start..end] (inclusive). Pure UTC string math —
// timezone-independent because callers pass local date strings.
function dateRange(start: string, end: string): string[] {
  const out: string[] = [];
  if (!start || !end || start > end) return out;
  let t = Date.parse(`${start}T00:00:00Z`);
  const last = Date.parse(`${end}T00:00:00Z`);
  while (t <= last) {
    out.push(new Date(t).toISOString().slice(0, 10));
    t += 86400000;
  }
  return out;
}

// Weekday name for a YYYY-MM-DD string ("Sunday"..."Saturday").
function dayNameOf(dateStr: string): string {
  const t = Date.parse(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(t)) return "";
  return DAY_NAMES[new Date(t).getUTCDay()];
}

/**
 * Dates within [start..end] the member is scheduled OFF:
 * explicit DayOff records (matched by full or first name) + recurring
 * defaults from the member profile (e.g. ["Sunday", "Monday"]).
 */
export function daysOffSetForMember(member: any, dayOffRecords: any[], start: string, end: string): Set<string> {
  const full = (member?.full_name || "").toLowerCase().trim();
  const first = (member?.full_name || "").split(" ")[0].toLowerCase().trim();
  const defaults = (member?.day_off_default || []).map((d: string) => (d || "").toLowerCase().trim());
  const off = new Set<string>();
  for (const r of dayOffRecords || []) {
    if (!r.date || r.date < start || r.date > end) continue;
    const sp = (r.salesperson || "").toLowerCase().trim();
    if (sp === full || (first && sp.split(" ")[0] === first)) off.add(r.date);
  }
  if (defaults.length) {
    for (const d of dateRange(start, end)) {
      if (defaults.includes(dayNameOf(d))) off.add(d);
    }
  }
  return off;
}

/**
 * Working days available in [start..end]: calendar days minus scheduled days off.
 * Every submission ratio should be measured against THIS, not raw calendar days.
 */
export function expectedWorkingDays(member: any, dayOffRecords: any[], start: string, end: string): number {
  const off = daysOffSetForMember(member, dayOffRecords, start, end);
  return Math.max(0, dateRange(start, end).length - off.size);
}