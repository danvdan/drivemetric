const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// All YYYY-MM-DD dates in [start..end] (inclusive). Pure UTC string math —
// timezone-independent because callers pass local date strings.
function dateRange(start, end) {
  const out = [];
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
function dayNameOf(dateStr) {
  const t = Date.parse(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(t)) return "";
  return DAY_NAMES[new Date(t).getUTCDay()];
}

/**
 * Dates within [start..end] the member is scheduled OFF:
 * explicit DayOff records (matched by user_id first, exact full name only as a legacy fallback)
 * + recurring defaults from the member profile (e.g. ["Sunday", "Monday"]).
 */
export function daysOffSetForMember(member, dayOffRecords, start, end) {
  const full = (member?.full_name || "").toLowerCase().trim();
  const userId = member?.user_id || null;
  const defaults = (member?.day_off_default || []).map(d => (d || "").toLowerCase().trim());
  const off = new Set();
  for (const r of dayOffRecords || []) {
    if (!r.date || r.date < start || r.date > end) continue;
    const sp = (r.salesperson || "").toLowerCase().trim();
    const identityMatch = userId && r.user_id ? r.user_id === userId : sp === full;
    if (identityMatch) off.add(r.date);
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
export function expectedWorkingDays(member, dayOffRecords, start, end) {
  const off = daysOffSetForMember(member, dayOffRecords, start, end);
  return Math.max(0, dateRange(start, end).length - off.size);
}