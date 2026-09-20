/**
 * Live Pulse helpers — merging DailyPulse (live during the day) with the
 * End-of-Day Checkout (the final snapshot), so Today's Move, the dashboard,
 * and the manager floor never show conflicting current-day numbers.
 *
 * Priority order (per spec):
 *   1. DailyPulse  — the live scoreboard, updated in seconds during the day.
 *   2. Checkout    — the end-of-day snapshot, used when no pulse exists or the
 *                    checkout is newer / more complete than the pulse.
 *   3. zero/default
 *
 * After a checkout is saved, the pulse is synced to the final checkout numbers,
 * so post-checkout the pulse stays the freshest and the two never disagree.
 */

const num = (v) => (v == null ? 0 : Number(v) || 0);

function ts(rec) {
  const raw = rec?.confirmed_at || rec?.metrics_updated_at || rec?.updated_date;
  if (!raw) return 0;
  const t = new Date(raw).getTime();
  return Number.isFinite(t) ? t : 0;
}

/**
 * Merge a single rep's DailyPulse + today's checkout into one current-day view.
 * Returns { calls, appts, drives, fresh, units, source }.
 */
export function currentDayActivity(pulse, checkout) {
  const p = pulse || null;
  const c = checkout || null;

  const pulseFresh = !!p && (num(p.calls) || num(p.appointments) || num(p.test_drives) || num(p.fresh_customers) || num(p.units_sold));
  const checkoutFresh = !!c && (num(c.callsMade) || num(c.appointmentsBooked) || num(c.testDrives));

  if (pulseFresh && checkoutFresh) {
    // Both have numbers — prefer whichever was updated most recently. A checkout
    // that's newer than the pulse is the more complete end-of-day record.
    if (ts(c) > ts(p)) {
      return { calls: num(c.callsMade), appts: num(c.appointmentsBooked), drives: num(c.testDrives), fresh: num(c.freshCustomers), units: num(p?.units_sold), source: "checkout" };
    }
    return { calls: num(p.calls), appts: num(p.appointments), drives: num(p.test_drives), fresh: num(p.fresh_customers), units: num(p.units_sold), source: "pulse" };
  }
  if (pulseFresh) {
    return { calls: num(p.calls), appts: num(p.appointments), drives: num(p.test_drives), fresh: num(p.fresh_customers), units: num(p.units_sold), source: "pulse" };
  }
  if (checkoutFresh) {
    return { calls: num(c.callsMade), appts: num(c.appointmentsBooked), drives: num(c.testDrives), fresh: num(c.freshCustomers), units: num(p?.units_sold), source: "checkout" };
  }
  return { calls: 0, appts: 0, drives: 0, fresh: 0, units: 0, source: "default" };
}

/**
 * Human-readable "updated X min ago" / "Pulse not updated today" / stale label.
 */
export function pulseUpdatedLabel(pulse, now = new Date()) {
  const raw = pulse?.confirmed_at || pulse?.metrics_updated_at || pulse?.updated_date;
  if (!raw) return { text: "Pulse not updated today", stale: true, minutes: null, status: "no_data" };
  const diffMs = now.getTime() - new Date(raw).getTime();
  if (diffMs < 0) return { text: "Updated just now", stale: false, minutes: 0, status: "fresh" };
  const minutes = Math.floor(diffMs / 60000);
  const status = minutes >= 240 ? "stale" : pulse?.source === "confirmed" ? "confirmed" : "fresh";
  if (minutes < 1) return { text: pulse?.source === "confirmed" ? "Confirmed just now" : "Updated just now", stale: false, minutes, status };
  if (minutes < 60) return { text: `${pulse?.source === "confirmed" ? "Confirmed" : "Updated"} ${minutes} min ago`, stale: minutes >= 240, minutes, status };
  const hours = Math.floor(minutes / 60);
  const remMin = minutes % 60;
  return { text: `${pulse?.source === "confirmed" ? "Confirmed" : "Updated"} ${hours}h ${remMin}m ago`, stale: hours >= 4, minutes, status };
}

/**
 * Is the sales day currently active, given dealership working hours?
 * Returns { active, dayStartMs, dayEndMs, elapsedPct }.
 */
export function dayProgress(settings, now = new Date()) {
  const startStr = settings?.sales_day_start || "09:00";
  const endStr = settings?.sales_day_end || "18:00";
  const [sh, sm] = startStr.split(":").map(Number);
  const [eh, em] = endStr.split(":").map(Number);
  const start = new Date(now);
  start.setHours(sh || 9, sm || 0, 0, 0);
  const end = new Date(now);
  end.setHours(eh || 18, em || 0, 0, 0);
  const total = end.getTime() - start.getTime();
  const elapsed = now.getTime() - start.getTime();
  const active = now.getTime() >= start.getTime() && now.getTime() <= end.getTime() && total > 0;
  let elapsedPct = 0;
  if (total > 0) elapsedPct = Math.max(0, Math.min(100, Math.round((elapsed / total) * 100)));
  return { active, elapsedPct, dayStart: start, dayEnd: end };
}