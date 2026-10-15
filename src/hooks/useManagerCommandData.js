import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useTeamMembers, useDealershipSettings } from "@/hooks/useTeamMembers";
import { localDateString } from "@/lib/localDate";
import { currentDayActivity, dayProgress, pulseUpdatedLabel } from "@/lib/livePulse";
import { daysOffSetForMember } from "@/lib/workDays";
import { recordsForMember } from "@/lib/repIdentity";

export function useManagerCommandData() {
  const { user } = useAuth();
  const dealershipId = user?.dealership_id;
  const today = localDateString();
  const monthStart = localDateString(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const { members } = useTeamMembers();
  const { settings } = useDealershipSettings();

  const { data: todaySubs = [] } = useQuery({
    queryKey: ["endOfDaySubmissions", today],
    queryFn: () => base44.entities.EndOfDaySubmission.filter({ date: today }),
  });

  const last7Start = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return localDateString(d);
  }, []);

  const planWindowStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return localDateString(d);
  }, []);

  const { data: last7Subs = [] } = useQuery({
    queryKey: ["endOfDaySubmissions", "last7"],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 500);
      return all.filter(s => s.date >= last7Start && s.dealership_id === dealershipId);
    },
  });

  const { data: monthSubs = [] } = useQuery({
    queryKey: ["endOfDaySubmissions", "month", monthStart],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 500);
      return all.filter(s => s.date >= monthStart && s.dealership_id === dealershipId);
    },
  });

  const { data: monthSales = [] } = useQuery({
    queryKey: ["carSales", "month", monthStart],
    queryFn: async () => {
      const all = await base44.entities.CarSale.list("-date", 500);
      return all.filter(s => !s.voided && s.date >= monthStart && s.dealership_id === dealershipId);
    },
  });

  // Days off for the whole trailing window (not just today) so consistency,
  // heat map, and accountability ratios exclude scheduled days off.
  const { data: daysOff = [] } = useQuery({
    queryKey: ["daysOff", "range", last7Start, today],
    queryFn: async () => {
      const all = await base44.entities.DayOff.list("-date", 500);
      return all.filter(d => d.date >= last7Start && d.dealership_id === dealershipId);
    },
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["attackPlanReviews", "all", dealershipId],
    queryFn: async () => {
      const all = await base44.entities.AttackPlanReview.list("-created_date", 200);
      return all.filter(r => r.dealership_id === dealershipId);
    },
    enabled: !!dealershipId,
  });

  const { data: attackPlanSubs = [] } = useQuery({
    queryKey: ["attackPlanSubmissions", "30d", dealershipId, planWindowStart],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 300);
      return all.filter(s =>
        s.dealership_id === dealershipId &&
        s.date >= planWindowStart &&
        (s.tomorrowAttackPlan || "").trim()
      );
    },
    enabled: !!dealershipId,
  });

  const { data: memories = [] } = useQuery({
    queryKey: ["coachMemory", "all", dealershipId],
    queryFn: async () => {
      const all = await base44.entities.CoachMemory.list("-coaching_date", 200);
      return all.filter(m => m.dealership_id === dealershipId);
    },
    enabled: !!dealershipId,
  });

  const { data: insights = [] } = useQuery({
    queryKey: ["salespersonInsights", "all", dealershipId],
    queryFn: async () => {
      const all = await base44.entities.SalespersonInsight.list("-generatedDate", 100);
      return all.filter(i => i.dealership_id === dealershipId);
    },
    enabled: !!dealershipId,
  });

  const { data: pulses = [] } = useQuery({
    queryKey: ["dailyPulse", "dealership", dealershipId, today],
    queryFn: () => base44.entities.DailyPulse.filter({ date: today }),
    enabled: !!dealershipId,
  });

  return useMemo(() => buildCommandData({
    members, settings, todaySubs, last7Subs, monthSubs, monthSales, daysOff, reviews, attackPlanSubs, memories, insights, pulses, last7Start, today,
  }), [members, settings, todaySubs, last7Subs, monthSubs, monthSales, daysOff, reviews, attackPlanSubs, memories, insights, pulses, last7Start, today]);
}

function buildCommandData({ members, settings, todaySubs, last7Subs, monthSubs, monthSales, daysOff, reviews, attackPlanSubs, memories, insights, pulses, last7Start, today }) {
  const now = new Date();
  const activeMembers = members.filter(m => m.active !== false && (m.role || "Sales Rep") === "Sales Rep");
  const offTodayByName = {};
  const reviewByCheckout = {};
  reviews.forEach(r => { reviewByCheckout[r.checkout_id] = r; });

  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const dayOfMonth = new Date().getDate();
  const expectedPct = Math.round((dayOfMonth / daysInMonth) * 100);
  const monthStart = localDateString(new Date(now.getFullYear(), now.getMonth(), 1));
  const monthEnd = localDateString(new Date(now.getFullYear(), now.getMonth() + 1, 0));

  const byRep = {};
  const attentionList = [];
  const heatMap = [];
  const checkoutStatus = [];

  for (const m of activeMembers) {
    const name = m.full_name;
    const displayFirst = (name || "").split(" ")[0].toLowerCase().trim();
    const myLast7 = recordsForMember(last7Subs, m);
    const myMonthSubs = recordsForMember(monthSubs, m);
    const myToday = recordsForMember(todaySubs, m).find((s) => s.date === today) || null;
    // Days off: explicit records + recurring defaults from the member profile
    const offToday = daysOffSetForMember(m, daysOff, today, today).size > 0;
    offTodayByName[name] = offToday;
    const offDates7 = daysOffSetForMember(m, daysOff, last7Start, today);
    const workingDays7 = Math.max(0, 7 - offDates7.size);
    // MTD working days: calendar days minus this rep's logged days off (records + defaults)
    const offMtdElapsed = daysOffSetForMember(m, daysOff, monthStart, today).size;
    const offMtdTotal = daysOffSetForMember(m, daysOff, monthStart, monthEnd).size;
    const repExpectedPct = Math.round((Math.max(0, dayOfMonth - offMtdElapsed) / Math.max(1, daysInMonth - offMtdTotal)) * 100);
    const isOff = offToday;

    const goalMtd = m.monthly_sales_goal || settings?.default_monthly_sales_goal || 12;
    const unitsMtd = recordsForMember(monthSales, m).length;
    const pacePct = goalMtd > 0 ? Math.round((unitsMtd / goalMtd) * 100) : null;

    const callGoal = m.daily_call_goal || settings?.default_daily_call_goal || 20;
    const apptGoal = m.daily_appointment_goal || settings?.default_daily_appointment_goal || 3;
    const driveGoal = m.daily_test_drive_goal || settings?.default_daily_test_drive_goal || 2;
    const minScore = m.minimum_daily_score || settings?.default_minimum_daily_score || 60;

    // Live Pulse (current-day) — merged with checkout so numbers never conflict
    const myPulse = recordsForMember(pulses, m)[0] || null;
    const live = currentDayActivity(myPulse, myToday);
    const dp = dayProgress(settings, now);
    const expectedCalls = Math.round((callGoal || 0) * (dp.elapsedPct / 100));
    const pulseState = pulseUpdatedLabel(myPulse, now);
    const pulseLabel = myPulse ? pulseState.text : "No Pulse today";
    const hasCurrentLiveData = !!myToday || (!!myPulse && !pulseState.stale);

    // Activity consistency (last 7 active days)
    const activeDays = myLast7.length;
    const daysBehindCalls = myLast7.filter(s => (Number(s.callsMade) || 0) < callGoal).length;
    const daysNoAppts = myLast7.filter(s => (Number(s.appointmentsBooked) || 0) === 0).length;
    const avgScore = activeDays > 0 ? Math.round(myLast7.reduce((a, s) => a + (Number(s.score) || 0), 0) / activeDays) : 0;

    // Latest checkout + attack plan + objections
    const lastSub = myMonthSubs[0] || myLast7[0] || null;
    const recentObjections = myMonthSubs.filter(s => s.objections).slice(0, 3).map(s => s.objections);
    const latestPlanSub = myMonthSubs.find(s => (s.tomorrowAttackPlan || "").trim()) || myLast7.find(s => (s.tomorrowAttackPlan || "").trim()) || null;
    const latestPlan = latestPlanSub?.tomorrowAttackPlan || null;
    // Manager-help is a current checkout state, not a month-long sticky flag.
    const managerHelpNeeded = !!lastSub?.managerHelpNeeded;
    const planAwaitingReview = !!latestPlanSub && !reviewByCheckout[latestPlanSub.id];

    // Coaching memory for this rep
    const myMems = recordsForMember(memories, m);
    const recurringWeakness = myMems.find(mm => mm.memory_type === "recurring_weakness");
    const activeCommitment = myMems.find(mm => mm.active !== false && (mm.result_status || "pending") === "pending" && mm.memory_type === "commitment");
    const lastResult = myMems.find(mm => mm.result_status && mm.result_status !== "pending");
    const latestInsight = recordsForMember(insights, m)[0] || null;
    const latestReview = latestPlanSub ? reviewByCheckout[latestPlanSub.id] : null;
    const managerFeedback = myMonthSubs.find(s => s.managerReply)?.managerReply || latestReview?.manager_note || null;

    // Repeating objection detection
    const priceObjections = recentObjections.filter(o => /price|payment|budget|afford|monthly|rate/i.test(o));
    const repeatingObjection = recurringWeakness
      || (priceObjections.length >= 2 ? { commitment: "repeating price objection" } : null);

    // ---- Needs Attention scoring ----
    const reasons = [];
    if (managerHelpNeeded) reasons.push({ priority: 1, icon: "🚨", label: "flagged for manager help", reason: "Flagged for manager help" });
    if (planAwaitingReview) reasons.push({ priority: 2, icon: "🎯", label: "attack plan awaiting review", reason: "Attack plan awaiting review" });
    if (daysBehindCalls >= 3) reasons.push({ priority: 3, icon: "🚨", label: `${daysBehindCalls} days behind call target`, reason: `${daysBehindCalls} days behind activity target` });
    if (activeDays >= 3 && daysNoAppts >= 3) reasons.push({ priority: 4, icon: "⚠️", label: `no appointments in ${daysNoAppts} active days`, reason: `No appointments in ${daysNoAppts} active days` });
    if (repeatingObjection) reasons.push({ priority: 5, icon: "🧠", label: repeatingObjection.commitment || "repeating objection", reason: repeatingObjection.commitment || "Repeating objection" });
    if (pacePct !== null && pacePct < repExpectedPct - 15) reasons.push({ priority: 6, icon: "📉", label: `below monthly pace (${pacePct}% vs ${repExpectedPct}% expected)`, reason: `Below monthly pace (${pacePct}% vs ${repExpectedPct}% expected)` });
    // Live pulse reasons (time-aware, mid-day). Never interpret stale/missing data as poor performance.
    if (!offToday && dp.active && hasCurrentLiveData && callGoal > 0 && live.calls < expectedCalls * 0.6 && dp.elapsedPct >= 35) {
      reasons.push({ priority: 3, icon: "🚨", label: `${live.calls}/${callGoal} calls at ${dp.elapsedPct}% of day`, reason: `${live.calls}/${callGoal} calls — execution gap mid-day` });
    }
    if (!offToday && dp.active && !myPulse && !myToday && dp.elapsedPct >= 35) {
      reasons.push({ priority: 4, icon: "❓", label: "no Pulse today", reason: "No Pulse today — current activity is unknown" });
    } else if (!offToday && myPulse && pulseState.stale && !myToday) {
      reasons.push({ priority: 4, icon: "⏳", label: `stale pulse (${pulseLabel})`, reason: `Stale Pulse — latest numbers may no longer be current` });
    }

    const topReason = reasons.sort((a, b) => a.priority - b.priority)[0] || null;
    if (topReason) {
      attentionList.push({ name, firstName: displayFirst, userId: m.user_id, member: m, priority: topReason.priority, icon: topReason.icon, reason: topReason.reason, label: topReason.label, pacePct, unitsMtd, goalMtd, pulseLabel, pulseStale: pulseState.stale, pulseMissing: !myPulse && !myToday, liveCalls: live.calls, callGoal });
    }

    // ---- Heat Map status ----
    let status = "On Pace";
    if (workingDays7 === 0) status = "Day Off";
    else if (managerHelpNeeded || (pacePct !== null && pacePct < 50) || activeDays === 0) status = "Needs Intervention";
    else if (pacePct !== null && pacePct >= 120 && daysBehindCalls <= 1) status = "On Fire";
    else if ((pacePct !== null && pacePct < 90) || daysBehindCalls >= 2) status = "Behind";

    heatMap.push({
      name, firstName: displayFirst, userId: m.user_id, member: m, status, pacePct, unitsMtd, goalMtd,
      avgScore, activeDays, workingDays7, daysOff7: offDates7.size, daysBehindCalls, daysNoAppts, minScore, lastSubDate: lastSub?.date || null,
      managerHelpNeeded, planAwaitingReview,
    });

    // ---- Checkout accountability ----
    let cs = "missing";
    if (isOff) cs = "dayOff";
    else if (myToday) cs = "submitted";
    else cs = "pending";
    checkoutStatus.push({ name, firstName: displayFirst, status: cs, submission: myToday || null, isOff, member: m, pulse: myPulse, pulseLabel, pulseStale: pulseState.stale });

    byRep[name] = {
      member: m, todaySub: myToday || null, lastSub, monthUnits: unitsMtd, goalMtd, pacePct,
      callGoal, apptGoal, driveGoal, minScore, recentObjections, latestPlan, latestInsight,
      activeCommitment, lastResult, latestReview, managerFeedback, managerHelpNeeded,
      planAwaitingReview, avgScore, activeDays, workingDays7,
      pulse: myPulse, pulseLabel, pulseStale: pulseState.stale, live,
    };
  }

  attentionList.sort((a, b) => a.priority - b.priority || (a.pacePct ?? 999) - (b.pacePct ?? 999));

  // ---- Floor stats ----
  const unitsMtd = monthSales.length;
  const goalMtd = activeMembers.reduce((a, m) => a + (m.monthly_sales_goal || settings?.default_monthly_sales_goal || 12), 0);
  // Floor activity uses LIVE pulse (merged with any checkout) so the manager sees
  // real-time calls/appts/drives during the day, not just submitted checkouts.
  let apptsToday = 0, drivesToday = 0, callsToday = 0;
  for (const m of activeMembers) {
    const live = currentDayActivity(recordsForMember(pulses, m)[0] || null, recordsForMember(todaySubs, m)[0] || null);
    callsToday += live.calls;
    apptsToday += live.appts;
    drivesToday += live.drives;
  }
  const checkoutsDone = todaySubs.length;
  const expectedToday = activeMembers.filter(m => !offTodayByName[m.full_name]).length;
  const pulseFresh = checkoutStatus.filter(c => !c.isOff && (c.submission || (c.pulse && !c.pulseStale))).length;
  const pulseStale = checkoutStatus.filter(c => !c.isOff && !c.submission && c.pulse && c.pulseStale).length;
  const pulseMissing = checkoutStatus.filter(c => !c.isOff && !c.submission && !c.pulse).length;
  const teamPacePct = goalMtd > 0 ? Math.round((unitsMtd / goalMtd) * 100) : 0;
  let paceLabel = "On Pace";
  if (teamPacePct >= 120) paceLabel = "On Fire";
  else if (teamPacePct < expectedPct - 15) paceLabel = "Behind";
  else if (teamPacePct < 50) paceLabel = "Struggling";

  // ---- Attack plan summary ----
  // Count actual submitted plans in the same 30-day window as the Attack Plan Board.
  // Manager-help requests remain a separate signal and never inflate plan counts.
  const openPlans = attackPlanSubs.filter(s => !reviewByCheckout[s.id]);
  const pendingCount = openPlans.length;
  const aiUpgrades = openPlans.length;
  const helpCount = activeMembers.filter(m => byRep[m.full_name]?.managerHelpNeeded).length;
  const planItems = openPlans.slice(0, 6).map(s => ({
    name: s.salesperson,
    submissionId: s.id,
    hasReview: false,
    needsHelp: !!s.managerHelpNeeded,
    date: s.date,
  }));

  // Near end of day?
  const dueTime = settings?.checkout_due_time || "18:00";
  const dueHour = parseInt(dueTime.split(":")[0], 10);
  const nowHour = new Date().getHours();
  const nearEod = nowHour >= dueHour - 1;

  // AI summary context
  const summaryContext = buildSummaryContext({ floorStats: { unitsMtd, goalMtd, apptsToday, drivesToday, callsToday, checkoutsDone, expectedToday, pulseFresh, pulseStale, pulseMissing, teamPacePct, paceLabel, expectedPct }, attentionList, heatMap, planItems });

  return {
    loading: false, today: today, settings, members: activeMembers,
    floorStats: { unitsMtd, goalMtd, apptsToday, drivesToday, callsToday, checkoutsDone, expectedToday, pulseFresh, pulseStale, pulseMissing, teamPacePct, paceLabel, expectedPct },
    attentionList, heatMap, byRep,
    attackPlanSummary: { pending: pendingCount, helpRequests: helpCount, aiUpgrades, items: planItems },
    checkoutStatus, nearEod,
    summaryContext,
  };
}

function buildSummaryContext({ floorStats, attentionList, heatMap, planItems }) {
  const lines = [];
  lines.push(`FLOOR TODAY: ${floorStats.unitsMtd} units MTD vs ${floorStats.goalMtd} goal (${floorStats.teamPacePct}% vs ${floorStats.expectedPct}% expected for the date). ${floorStats.checkoutsDone}/${floorStats.expectedToday} checkouts in. Known live totals: ${floorStats.callsToday} calls, ${floorStats.apptsToday} appts, ${floorStats.drivesToday} test drives. Pulse freshness: ${floorStats.pulseFresh} current, ${floorStats.pulseStale} stale, ${floorStats.pulseMissing} missing. IMPORTANT: stale or missing Pulse data means activity is unknown, not poor performance.`);
  if (attentionList.length) {
    lines.push("NEEDS ATTENTION:");
    attentionList.slice(0, 8).forEach(a => lines.push(`- ${a.name}: ${a.label} (${a.unitsMtd}/${a.goalMtd} units, ${a.pacePct ?? "—"}% pace)`));
  }
  const fire = heatMap.filter(h => h.status === "On Fire").map(h => h.name);
  const behind = heatMap.filter(h => h.status === "Behind" || h.status === "Needs Intervention").map(h => h.name);
  if (fire.length) lines.push("PACING WELL: " + fire.join(", "));
  if (behind.length) lines.push("STRUGGLING: " + behind.join(", "));
  if (planItems.length) lines.push(`ATTACK PLANS: ${planItems.length} submitted, ${planItems.filter(p => !p.hasReview).length} awaiting review.`);
  return lines.join("\n");
}