import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useTeamMembers, useDealershipSettings } from "@/hooks/useTeamMembers";
import { localDateString } from "@/lib/localDate";

const TODAY = localDateString();

function firstNameKey(name) {
  return (name || "").split(" ")[0].toLowerCase().trim();
}

// Last N days of submissions for a member (first-name matched)
function subsForMember(subs, name) {
  const fk = firstNameKey(name);
  return subs.filter(s => firstNameKey(s.salesperson) === fk);
}

export function useManagerCommandData() {
  const { user } = useAuth();
  const dealershipId = user?.dealership_id;
  const { members } = useTeamMembers();
  const { settings } = useDealershipSettings();

  const { data: todaySubs = [] } = useQuery({
    queryKey: ["endOfDaySubmissions", TODAY],
    queryFn: () => base44.entities.EndOfDaySubmission.filter({ date: TODAY }),
  });

  const last7Start = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return localDateString(d);
  }, []);

  const { data: last7Subs = [] } = useQuery({
    queryKey: ["endOfDaySubmissions", "last7"],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 500);
      return all.filter(s => s.date >= last7Start && s.dealership_id === dealershipId);
    },
  });

  const monthStart = useMemo(() => localDateString(new Date(new Date().getFullYear(), new Date().getMonth(), 1)), []);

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

  const { data: daysOff = [] } = useQuery({
    queryKey: ["daysOff", TODAY],
    queryFn: () => base44.entities.DayOff.filter({ date: TODAY }),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["attackPlanReviews", "all", dealershipId],
    queryFn: async () => {
      const all = await base44.entities.AttackPlanReview.list("-created_date", 200);
      return all.filter(r => r.dealership_id === dealershipId);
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

  return useMemo(() => buildCommandData({
    members, settings, todaySubs, last7Subs, monthSubs, monthSales, daysOff, reviews, memories, insights,
  }), [members, settings, todaySubs, last7Subs, monthSubs, monthSales, daysOff, reviews, memories, insights]);
}

function buildCommandData({ members, settings, todaySubs, last7Subs, monthSubs, monthSales, daysOff, reviews, memories, insights }) {
  const activeMembers = members.filter(m => m.active !== false);
  const offSet = new Set(daysOff.map(d => d.salesperson));
  const todaySubByFirst = {};
  todaySubs.forEach(s => { todaySubByFirst[firstNameKey(s.salesperson)] = s; });
  const reviewByCheckout = {};
  reviews.forEach(r => { reviewByCheckout[r.checkout_id] = r; });
  const insightByFirst = {};
  insights.forEach(i => { insightByFirst[firstNameKey(i.salesperson)] = i; });

  // Month sales per member (first-name)
  const monthSalesByFirst = {};
  monthSales.forEach(s => { const k = firstNameKey(s.salesperson); monthSalesByFirst[k] = (monthSalesByFirst[k] || 0) + 1; });

  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const dayOfMonth = new Date().getDate();
  const expectedPct = Math.round((dayOfMonth / daysInMonth) * 100);

  const byRep = {};
  const attentionList = [];
  const heatMap = [];
  const checkoutStatus = [];

  for (const m of activeMembers) {
    const name = m.full_name;
    const fk = firstNameKey(name);
    const myLast7 = subsForMember(last7Subs, name);
    const myMonthSubs = subsForMember(monthSubs, name);
    const myToday = todaySubByFirst[fk];
    const isOff = offSet.has(name);

    const goalMtd = m.monthly_sales_goal || settings?.default_monthly_sales_goal || 12;
    const unitsMtd = monthSalesByFirst[fk] || 0;
    const pacePct = goalMtd > 0 ? Math.round((unitsMtd / goalMtd) * 100) : null;

    const callGoal = m.daily_call_goal || settings?.default_daily_call_goal || 20;
    const apptGoal = m.daily_appointment_goal || settings?.default_daily_appointment_goal || 3;
    const driveGoal = m.daily_test_drive_goal || settings?.default_daily_test_drive_goal || 2;
    const minScore = m.minimum_daily_score || settings?.default_minimum_daily_score || 60;

    // Activity consistency (last 7 active days)
    const activeDays = myLast7.length;
    const daysBehindCalls = myLast7.filter(s => (Number(s.callsMade) || 0) < callGoal).length;
    const daysNoAppts = myLast7.filter(s => (Number(s.appointmentsBooked) || 0) === 0).length;
    const avgScore = activeDays > 0 ? Math.round(myLast7.reduce((a, s) => a + (Number(s.score) || 0), 0) / activeDays) : 0;

    // Latest checkout + attack plan + objections
    const lastSub = myMonthSubs[0] || myLast7[0] || null;
    const recentObjections = myMonthSubs.filter(s => s.objections).slice(0, 3).map(s => s.objections);
    const latestPlan = lastSub?.tomorrowAttackPlan || null;
    const managerHelpNeeded = myMonthSubs.some(s => s.managerHelpNeeded);
    const planAwaitingReview = lastSub && (lastSub.tomorrowAttackPlan) && !reviewByCheckout[lastSub.id];

    // Coaching memory for this rep
    const myMems = memories.filter(mm => firstNameKey(mm.salesperson) === fk);
    const recurringWeakness = myMems.find(mm => mm.memory_type === "recurring_weakness");
    const activeCommitment = myMems.find(mm => mm.active !== false && (mm.result_status || "pending") === "pending" && mm.memory_type === "commitment");
    const lastResult = myMems.find(mm => mm.result_status && mm.result_status !== "pending");
    const latestInsight = insightByFirst[fk] || null;
    const latestReview = lastSub ? reviewByCheckout[lastSub.id] : null;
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
    if (pacePct !== null && pacePct < expectedPct - 15) reasons.push({ priority: 6, icon: "📉", label: `below monthly pace (${pacePct}% vs ${expectedPct}% expected)`, reason: `Below monthly pace (${pacePct}% vs ${expectedPct}% expected)` });

    const topReason = reasons.sort((a, b) => a.priority - b.priority)[0] || null;
    if (topReason) {
      attentionList.push({ name, firstName: fk, userId: m.user_id, member: m, priority: topReason.priority, icon: topReason.icon, reason: topReason.reason, label: topReason.label, pacePct, unitsMtd, goalMtd });
    }

    // ---- Heat Map status ----
    let status = "On Pace";
    if (managerHelpNeeded || (pacePct !== null && pacePct < 50) || activeDays === 0) status = "Needs Intervention";
    else if (pacePct !== null && pacePct >= 120 && daysBehindCalls <= 1) status = "On Fire";
    else if ((pacePct !== null && pacePct < 90) || daysBehindCalls >= 2) status = "Behind";

    heatMap.push({
      name, firstName: fk, userId: m.user_id, member: m, status, pacePct, unitsMtd, goalMtd,
      avgScore, activeDays, daysBehindCalls, daysNoAppts, minScore, lastSubDate: lastSub?.date || null,
      managerHelpNeeded, planAwaitingReview,
    });

    // ---- Checkout accountability ----
    let cs = "missing";
    if (isOff) cs = "dayOff";
    else if (myToday) cs = "submitted";
    else cs = "pending";
    checkoutStatus.push({ name, firstName: fk, status: cs, submission: myToday || null, isOff, member: m });

    byRep[name] = {
      member: m, todaySub: myToday || null, lastSub, monthUnits: unitsMtd, goalMtd, pacePct,
      callGoal, apptGoal, driveGoal, minScore, recentObjections, latestPlan, latestInsight,
      activeCommitment, lastResult, latestReview, managerFeedback, managerHelpNeeded,
      planAwaitingReview, avgScore, activeDays,
    };
  }

  attentionList.sort((a, b) => a.priority - b.priority || (a.pacePct ?? 999) - (b.pacePct ?? 999));

  // ---- Floor stats ----
  const unitsMtd = monthSales.length;
  const goalMtd = activeMembers.reduce((a, m) => a + (m.monthly_sales_goal || settings?.default_monthly_sales_goal || 12), 0);
  const apptsToday = todaySubs.reduce((a, s) => a + (Number(s.appointmentsBooked) || 0), 0);
  const drivesToday = todaySubs.reduce((a, s) => a + (Number(s.testDrives) || 0), 0);
  const callsToday = todaySubs.reduce((a, s) => a + (Number(s.callsMade) || 0), 0);
  const checkoutsDone = todaySubs.length;
  const expectedToday = activeMembers.filter(m => !offSet.has(m.full_name)).length;
  const teamPacePct = goalMtd > 0 ? Math.round((unitsMtd / goalMtd) * 100) : 0;
  let paceLabel = "On Pace";
  if (teamPacePct >= 120) paceLabel = "On Fire";
  else if (teamPacePct < expectedPct - 15) paceLabel = "Behind";
  else if (teamPacePct < 50) paceLabel = "Struggling";

  // ---- Attack plan summary ----
  const planItems = [];
  let pendingCount = 0, helpCount = 0, aiUpgrades = 0;
  for (const m of activeMembers) {
    const r = byRep[m.full_name];
    if (!r?.lastSub) continue;
    if (r.lastSub.tomorrowAttackPlan || r.lastSub.managerHelpNeeded) {
      const hasReview = !!reviewByCheckout[r.lastSub.id];
      if (!hasReview) pendingCount++;
      if (r.lastSub.managerHelpNeeded) helpCount++;
      if (r.lastSub.tomorrowAttackPlan && !reviewByCheckout[r.lastSub.id]?.ai_improved_plan) aiUpgrades++;
      planItems.push({ name: m.full_name, submissionId: r.lastSub.id, hasReview, needsHelp: r.lastSub.managerHelpNeeded });
    }
  }

  // Near end of day?
  const dueTime = settings?.checkout_due_time || "18:00";
  const dueHour = parseInt(dueTime.split(":")[0], 10);
  const nowHour = new Date().getHours();
  const nearEod = nowHour >= dueHour - 1;

  // AI summary context
  const summaryContext = buildSummaryContext({ floorStats: { unitsMtd, goalMtd, apptsToday, drivesToday, callsToday, checkoutsDone, expectedToday, teamPacePct, paceLabel, expectedPct }, attentionList, heatMap, planItems });

  return {
    loading: false, today: TODAY, settings, members: activeMembers,
    floorStats: { unitsMtd, goalMtd, apptsToday, drivesToday, callsToday, checkoutsDone, expectedToday, teamPacePct, paceLabel, expectedPct },
    attentionList, heatMap, byRep,
    attackPlanSummary: { pending: pendingCount, helpRequests: helpCount, aiUpgrades, items: planItems },
    checkoutStatus, nearEod,
    summaryContext,
  };
}

function buildSummaryContext({ floorStats, attentionList, heatMap, planItems }) {
  const lines = [];
  lines.push(`FLOOR TODAY: ${floorStats.unitsMtd} units MTD vs ${floorStats.goalMtd} goal (${floorStats.teamPacePct}% vs ${floorStats.expectedPct}% expected for the date). ${floorStats.checkoutsDone}/${floorStats.expectedToday} checkouts in. ${floorStats.callsToday} calls, ${floorStats.apptsToday} appts, ${floorStats.drivesToday} test drives today.`);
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