import { dayProgress } from "@/lib/livePulse";

/**
 * Time-aware live performance classification for a single rep's current day.
 * Returns one of: "execution_gap" | "technique_gap" | "winning" | "on_track" | "stale"
 * with a direct, numbers-driven coach message (no fluff).
 *
 * @param {object} activity - { calls, appts, drives, units } (current-day merged view)
 * @param {object} goals   - { callGoal, apptGoal, driveGoal }
 * @param {object} settings - dealership settings (for working hours)
 * @param {Date}   now
 */
export function classifyLivePerformance(activity, goals, settings, now = new Date()) {
  const { calls, appts, drives, units } = activity;
  const { callGoal, apptGoal, driveGoal } = goals;
  const { active, elapsedPct } = dayProgress(settings, now);

  // Expected activity at this point in the day (linear with the day's progress).
  const expectedCalls = Math.round((callGoal || 0) * (elapsedPct / 100));
  const expectedAppts = Math.round((apptGoal || 0) * (elapsedPct / 100));

  const callsMet = callGoal > 0 && calls >= callGoal;
  const apptsMet = apptGoal > 0 && appts >= apptGoal;
  const drivesMet = driveGoal > 0 && drives >= driveGoal;

  // WINNING: beating appointment + drive targets, strong pace.
  if (apptsMet && drivesMet) {
    return {
      type: "winning",
      message: `You've already beaten your appointment target (${appts}/${apptGoal}) and hit your drive goal. Protect those appointments and work your hottest unsold follow-up instead of chasing empty volume.`,
    };
  }

  // TECHNIQUE GAP: activity target hit (or exceeded) but results weak.
  if (callsMet && apptGoal > 0 && appts === 0) {
    return {
      type: "technique_gap",
      message: `You've done enough call volume (${calls}/${callGoal}). Stop adding calls just to chase the number. Your appointment conversion is the problem — 0/${apptGoal}. Slow down and ask directly for the visit.`,
    };
  }
  if (callsMet && apptGoal > 0 && appts > 0 && calls > callGoal * 1.3 && appts < expectedAppts) {
    return {
      type: "technique_gap",
      message: `Calls are strong (${calls}) but appointments lag (${appts}/${apptGoal}). Your conversion is the issue, not your effort. Qualify harder and ask for the appointment on every call.`,
    };
  }

  // EXECUTION GAP: below activity target, and far enough into the day that it matters.
  if (active && callGoal > 0 && calls < expectedCalls && elapsedPct >= 35) {
    const remaining = callGoal - calls;
    return {
      type: "execution_gap",
      message: `Execution is the issue. You're at ${calls}/${callGoal} calls with ${elapsedPct}% of the day gone. You need ${remaining} more — get ${Math.ceil(remaining / 2)} done before your next break.`,
    };
  }

  // On track
  if (active && calls >= expectedCalls * 0.8) {
    return {
      type: "on_track",
      message: `You're on pace — ${calls}/${callGoal} calls at ${elapsedPct}% of the day. Keep the rhythm and convert the next conversation into a visit.`,
    };
  }

  // Early in the day / inactive / not enough signal — don't panic.
  if (!active || elapsedPct < 25) {
    return {
      type: "on_track",
      message: `It's early. ${calls} calls so far is fine — build momentum and check back after your first break.`,
    };
  }

  return {
    type: "on_track",
    message: `Stay on it. ${calls}/${callGoal} calls, ${appts}/${apptGoal} appts so far.`,
  };
}

/**
 * Build a compact, LLM-friendly live-context string for Today's Move / Ask Coach.
 */
export function liveContextString(activity, goals, settings, now = new Date()) {
  const { active, elapsedPct } = dayProgress(settings, now);
  const verdict = classifyLivePerformance(activity, goals, settings, now);
  return [
    `LIVE PULSE (current day, ${active ? `${elapsedPct}% through the sales day` : "outside sales hours"}):`,
    `- Calls: ${activity.calls} / ${goals.callGoal || "—"}`,
    `- Appointments: ${activity.appts} / ${goals.apptGoal || "—"}`,
    `- Test drives: ${activity.drives} / ${goals.driveGoal || "—"}`,
    `- Units today: ${activity.units}`,
    `LIVE COACHING VERDICT: ${verdict.type.replace("_", " ")} — ${verdict.message}`,
  ].join("\n");
}