import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Phone, Car, CalendarCheck, ClipboardCheck, ChevronRight, RefreshCw, Sparkles, Brain } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import MySubmissionDetail from "@/components/MySubmissionDetail";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { AnimatePresence } from "framer-motion";
import SuccessFunnel from "@/components/SuccessFunnel";
import PaceSpeedometer from "@/components/PaceSpeedometer";
import SuccessCelebration from "@/components/SuccessCelebration";
import WinFeed from "@/components/WinFeed";
import CoachInsightCard from "@/components/CoachInsightCard";
import CoachingNotifications from "@/components/CoachingNotifications";
import AttackPlanFeedback from "@/components/AttackPlanFeedback";
import AskCoach from "@/components/AskCoach";
import TodaysMove from "@/components/TodaysMove";
import DailyTargetStrip from "@/components/DailyTargetStrip";
import CoachingHistory from "@/components/CoachingHistory";
import Achievements from "@/components/Achievements";
import { formatMemoryContext } from "@/lib/coachMemory";
import ErrorBoundary from "@/components/ErrorBoundary";

import { localDateString } from "@/lib/localDate";
import LivePulseCard from "@/components/livePulse/LivePulseCard";
import { useMyPulse } from "@/hooks/usePulse";
import { useDealershipSettings } from "@/hooks/useTeamMembers";
import { currentDayActivity, pulseUpdatedLabel } from "@/lib/livePulse";
import { liveContextString } from "@/lib/liveCoaching";
import { expectedWorkingDays } from "@/lib/workDays";

function todayString() {
  return localDateString();
}

function getMonthRange() {
  const now = new Date();
  const start = localDateString(new Date(now.getFullYear(), now.getMonth(), 1));
  const end = localDateString(now);
  const monthEnd = localDateString(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysElapsed = now.getDate();
  return { start, end, monthEnd, totalDays, daysElapsed };
}

function StatCard({ title, value, icon, color = "text-slate-700" }) {
  return (
    <Card>
      <CardContent className="p-5 flex items-center justify-between">
        <div>
          <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide">{title}</div>
          <div className={`text-3xl font-black ${color}`}>{value}</div>
        </div>
        <div className="text-slate-300">{icon}</div>
      </CardContent>
    </Card>
  );
}

function getSalespersonName(user) {
  return user?.salesperson_name || "";
}

export default function MyStats() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const repName = getSalespersonName(user);
  const [selectedSub, setSelectedSub] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [generatingInsight, setGeneratingInsight] = useState(false);
  const askCoachRef = useRef(null);

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["mySubmissions"] });
  }, [queryClient]);

  const generateMyInsight = useCallback(async () => {
    setGeneratingInsight(true);
    try {
      await base44.functions.invoke("generateCoachInsights", {});
      await queryClient.invalidateQueries({ queryKey: ["myInsight"] });
    } catch (e) {
      console.error("generateMyInsight error:", e);
    }
    setGeneratingInsight(false);
  }, [queryClient]);

  const { pullY, triggered } = usePullToRefresh(handleRefresh);
  const { start, end, monthEnd, totalDays, daysElapsed } = getMonthRange();
  const today = todayString();

  const { byName: teamByMember } = useTeamMembers();
  const teamMember = teamByMember[repName];
  const monthlyGoal = teamMember?.monthly_sales_goal || 12;
  const { settings } = useDealershipSettings();
  const { pulse } = useMyPulse(today);

  const { data: allSubs = [] } = useQuery({
    queryKey: ["mySubmissions", repName],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 200);
      const firstName = repName.split(" ")[0].toLowerCase();
      return all.filter(s => {
        const sp = (s.salesperson || "").toLowerCase();
        return sp === repName.toLowerCase() || sp === firstName;
      });
    },
    enabled: !!repName,
  });

  const { data: mySales = [] } = useQuery({
    queryKey: ["myCarSales", repName, start, end],
    queryFn: async () => {
      const all = await base44.entities.CarSale.list("-date", 200);
      const firstName = repName.split(" ")[0].toLowerCase();
      return all.filter(s => {
        const sp = (s.salesperson || "").toLowerCase();
        return !s.voided && (sp === repName.toLowerCase() || sp === firstName) && s.date >= start && s.date <= end;
      });
    },
    enabled: !!repName,
  });

  const { data: myInsight = null } = useQuery({
    queryKey: ["myInsight", user?.id],
    queryFn: async () => {
      try {
        const res = await base44.functions.invoke("getMyInsight", {});
        const body = res.data || res;
        if (body?.insight) return body.insight;
      } catch (e) {
        console.error("getMyInsight error:", e);
      }
      try {
        const insights = await base44.entities.SalespersonInsight.filter(
          { user_id: user.id },
          "-generatedDate",
          5
        );
        if (insights.length > 0) return insights[0];
      } catch (e) {
        console.error("Direct insight query error:", e);
      }
      return null;
    },
    enabled: !!repName && !!user?.id,
  });

  const { data: coachMemories = [] } = useQuery({
    queryKey: ["coachMemory", repName, user?.id],
    queryFn: async () => {
      const all = await base44.entities.CoachMemory.list("-coaching_date", 60);
      const firstName = repName.split(" ")[0].toLowerCase();
      return all.filter(m => {
        if (m.user_id && user?.id && m.user_id === user.id) return true;
        const sp = (m.salesperson || "").toLowerCase();
        return sp === repName.toLowerCase() || sp === firstName;
      });
    },
    enabled: !!repName && !!user?.id,
  });

  const { data: myDayOffs = [] } = useQuery({
    queryKey: ["myDaysOff", repName, start, monthEnd],
    queryFn: async () => {
      const all = await base44.entities.DayOff.list("-date", 200);
      const firstName = repName.split(" ")[0].toLowerCase();
      return all.filter(d => {
        const sp = (d.salesperson || "").toLowerCase();
        return sp === repName.toLowerCase() || sp === firstName;
      });
    },
    enabled: !!repName,
  });

  const memoryContext = formatMemoryContext(coachMemories);

  // MTD pacing runs on WORKING days: calendar days minus this rep's logged days off
  const workingDaysElapsed = teamMember ? expectedWorkingDays(teamMember, myDayOffs, start, today) : daysElapsed;
  const workingDaysTotal = teamMember ? expectedWorkingDays(teamMember, myDayOffs, start, monthEnd) : totalDays;
  const paceElapsed = Math.max(1, workingDaysElapsed);
  const paceTotal = Math.max(1, workingDaysTotal);

  const monthSubs = useMemo(() => allSubs.filter(s => s.date >= start && s.date <= end), [allSubs, start, end]);
  const todaySub = useMemo(() => allSubs.find(s => s.date === today), [allSubs, today]);
  const liveActivity = useMemo(() => currentDayActivity(pulse, todaySub), [pulse, todaySub]);
  const pulseStatus = useMemo(() => pulseUpdatedLabel(pulse), [pulse?.updated_date, pulse?.metrics_updated_at, pulse?.confirmed_at, pulse?.source]);
  const liveContext = useMemo(
    () => liveContextString(
      { calls: liveActivity.calls, appts: liveActivity.appts, drives: liveActivity.drives, units: liveActivity.units },
      { callGoal: teamMember?.daily_call_goal || 0, apptGoal: teamMember?.daily_appointment_goal || 0, driveGoal: teamMember?.daily_test_drive_goal || 0 },
      settings
    ),
    [liveActivity, teamMember, settings]
  );
  const fullMemoryContext = useMemo(() => (liveContext ? liveContext + "\n\n" + (memoryContext || "") : memoryContext), [liveContext, memoryContext]);

  const monthCalls = useMemo(() => monthSubs.reduce((sum, s) => sum + (Number(s.callsMade) || 0), 0), [monthSubs]);
  const monthTestDrives = useMemo(() => monthSubs.reduce((sum, s) => sum + (Number(s.testDrives) || 0), 0), [monthSubs]);
  const monthSales = mySales.length;

  const totals = useMemo(() => monthSubs.reduce(
    (acc, s) => ({
      calls: acc.calls + (Number(s.callsMade) || 0),
      drives: acc.drives + (Number(s.testDrives) || 0),
      appts: acc.appts + (Number(s.appointmentsBooked) || 0),
      days: acc.days + 1,
      totalScore: acc.totalScore + (Number(s.score) || 0),
    }),
    { calls: 0, drives: 0, appts: 0, days: 0, totalScore: 0 }
  ), [monthSubs]);

  const avgScore = totals.days > 0 ? Math.round(totals.totalScore / totals.days) : 0;

  // Context for TODAY'S MOVE — everything the AI coach needs in one object
  const todaysMoveContext = useMemo(() => {
    const lastPlan = allSubs.find(s => s.tomorrowAttackPlan)?.tomorrowAttackPlan || "";
    const lastObjection = allSubs.find(s => s.objections)?.objections || "";
    const coachingSummary = myInsight ? `${myInsight.headline || ""} ${myInsight.coachingTip || ""}`.trim() : "";
    const managerFeedback = todaySub?.managerReply || "";
    const pacePct = monthlyGoal > 0 && paceElapsed > 0
      ? Math.round((monthSales / (monthlyGoal * paceElapsed / paceTotal)) * 100)
      : 0;
    return {
      repName,
      todayCalls: liveActivity.calls,
      todayAppts: liveActivity.appts,
      todayDrives: liveActivity.drives,
      todayScore: todaySub?.score ?? null,
      checkoutComplete: !!todaySub,
      dailyCallGoal: teamMember?.daily_call_goal || 0,
      dailyApptGoal: teamMember?.daily_appointment_goal || 0,
      dailyDriveGoal: teamMember?.daily_test_drive_goal || 0,
      minDailyScore: teamMember?.minimum_daily_score || 0,
      monthSales,
      monthlyGoal,
      pacePct,
      daysElapsed: paceElapsed,
      totalDays: paceTotal,
      lastPlan,
      lastObjection,
      coachingSummary,
      managerFeedback,
      pulseExists: !!pulse,
      pulseFreshness: pulseStatus.text,
      pulseStale: pulseStatus.stale,
    };
  }, [allSubs, myInsight, todaySub, teamMember, repName, monthSales, monthlyGoal, paceElapsed, paceTotal, liveActivity, pulse, pulseStatus]);

  // Achievement data — earned only from real, measurable behaviors
  const achData = useMemo(() => ({
    pacePct: todaysMoveContext.pacePct,
    callsToday: Number(todaySub?.callsMade) || 0,
    callGoal: teamMember?.daily_call_goal || 0,
    apptsToday: Number(todaySub?.appointmentsBooked) || 0,
    apptGoal: teamMember?.daily_appointment_goal || 0,
    drivesToday: Number(todaySub?.testDrives) || 0,
    driveGoal: teamMember?.daily_test_drive_goal || 0,
    cleanSweep: !!(todaySub?.tasksCompleted && todaySub?.hotCustomersFollowedUp && todaySub?.internetLeadLogUpdated === "Yes" && (todaySub?.score || 0) >= (teamMember?.minimum_daily_score || 0)),
    attackMode: !!todaySub?.tomorrowAttackPlan && (coachMemories.some(m => m.result_status === "achieved") || (todaySub?.score || 0) >= (teamMember?.minimum_daily_score || 0)),
    units: monthSales,
    goal: monthlyGoal,
  }), [todaysMoveContext, todaySub, teamMember, coachMemories, monthSales, monthlyGoal]);

  const handleStartAttack = useCallback(() => {
    if (!todaySub) {
      navigate("/submit");
      return;
    }
    askCoachRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [todaySub, navigate]);

  const celebratedRef = useRef(new Set());
  const firstDataLoad = useRef(true);
  const [celebration, setCelebration] = useState(null);

  useEffect(() => {
    if (!repName) return;
    const todayCalls = Number(todaySub?.callsMade) || 0;
    const todayTestDrives = Number(todaySub?.testDrives) || 0;
    const todayScore = Number(todaySub?.score) || 0;

    const milestones = [
      { key: "goal_crushed", check: () => monthlyGoal > 0 && monthSales >= monthlyGoal },
      { key: "double_digits", check: () => monthSales >= 10 },
      { key: "five_alive", check: () => monthSales >= 5 },
      { key: "hat_trick", check: () => monthSales >= 3 },
      { key: "first_one_in", check: () => monthSales >= 1 },
      { key: "winning_the_day", check: () => todayScore >= 80 },
      { key: "dialing", check: () => todayCalls >= 10 },
      { key: "wheel_time", check: () => todayTestDrives >= 3 },
    ];

    if (firstDataLoad.current) {
      firstDataLoad.current = false;
      milestones.forEach(m => { if (m.check()) celebratedRef.current.add(m.key); });
      return;
    }

    for (const m of milestones) {
      if (m.check() && !celebratedRef.current.has(m.key)) {
        celebratedRef.current.add(m.key);
        setCelebration({
          milestoneKey: m.key,
          stats: { calls: todayCalls, testDrives: todayTestDrives, sales: monthSales, beatingAverage: todayScore > 0, monthlyGoal },
        });
        break;
      }
    }
  }, [mySales, todaySub, repName, monthSales, monthlyGoal]);

  const last7Start = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    return localDateString(cutoff);
  }, []);
  // Working days available in the last 7: calendar days minus recurring days
  // off on the profile (explicit manager-logged days off are admin-only).
  const workingDays7 = useMemo(
    () => (teamMember ? expectedWorkingDays(teamMember, myDayOffs, last7Start, today) : 7),
    [teamMember, myDayOffs, last7Start, today]
  );
  const last7 = useMemo(() => {
    return allSubs
      .filter(s => s.date >= last7Start)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(s => ({
        date: s.date.slice(5),
        score: s.score || 0,
        calls: Number(s.callsMade) || 0,
        appts: Number(s.appointmentsBooked) || 0,
      }));
  }, [allSubs, last7Start]);

  const monthLabel = new Date().toLocaleString("default", { month: "long", year: "numeric" });

  if (!repName) {
    return (
      <div className="max-w-lg mx-auto mt-20 text-center space-y-4">
        <ClipboardCheck className="w-16 h-16 text-slate-300 mx-auto" />
        <h2 className="text-2xl font-black">No Profile Set Up</h2>
        <p className="text-slate-500">Your account doesn't have a salesperson name linked yet. Please contact your manager to get set up.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-16">
      <PullToRefreshIndicator pullY={pullY} triggered={triggered} />

      {/* Header */}
      <div className="bg-black text-white rounded-2xl p-5 shadow-lg">
        <div className="flex items-center gap-3">
          <ClipboardCheck className="w-7 h-7" />
          <div>
            <h1 className="text-xl font-black leading-tight">My Stats — {repName}</h1>
            <p className="text-slate-300 text-xs">{monthLabel}</p>
          </div>
        </div>
      </div>

      {/* Today's status */}
      <Card className={todaySub ? "border-green-300 bg-green-50" : "border-amber-300 bg-amber-50"}>
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <div className="font-black text-sm">{todaySub ? "✅ Checkout submitted today" : "⏳ No checkout yet today"}</div>
            {todaySub && (
              <div className="text-xs text-slate-600 mt-1">Score: <strong>{todaySub.score}</strong> · Status: <strong>{todaySub.status}</strong></div>
            )}
          </div>
          {!todaySub && (
            <button onClick={() => navigate("/submit")} className="bg-black text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors">
              Finish Checkout
            </button>
          )}
        </CardContent>
      </Card>

      {/* 1 — TODAY'S MOVE */}
      <ErrorBoundary fallback={<div className="bg-red-50 border border-red-300 rounded-xl p-4 text-sm font-bold text-red-700">⚠️ Today's Move unavailable</div>}>
        <TodaysMove context={todaysMoveContext} memoryContext={fullMemoryContext} onStart={handleStartAttack} />
      </ErrorBoundary>

      {/* 2 — DAILY TARGET STRIP */}
      <DailyTargetStrip
        todayCalls={liveActivity.calls}
        todayAppts={liveActivity.appts}
        todayDrives={liveActivity.drives}
        monthSales={monthSales}
        teamMember={teamMember}
      />

      {/* LIVE PULSE — real-time scoreboard */}
      <ErrorBoundary fallback={<div className="bg-red-50 border border-red-300 rounded-xl p-4 text-sm font-bold text-red-700">⚠️ Live Pulse unavailable</div>}>
        <LivePulseCard
          goals={{
            callGoal: teamMember?.daily_call_goal || 0,
            apptGoal: teamMember?.daily_appointment_goal || 0,
            driveGoal: teamMember?.daily_test_drive_goal || 0,
          }}
          monthSales={monthSales}
          monthlyGoal={monthlyGoal}
        />
      </ErrorBoundary>

      {/* Achievements — earned from real behaviors */}
      <Achievements data={achData} />

      {/* 3 — Coaching notifications / urgent manager feedback */}
      <ErrorBoundary fallback={<div className="bg-red-50 border border-red-300 rounded-xl p-4 text-sm font-bold text-red-700">⚠️ Coaching Notifications failed to load</div>}>
        <CoachingNotifications repName={repName} />
      </ErrorBoundary>

      {/* 4 — COACH'S READ */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-yellow-500" />
            <h2 className="text-sm font-black text-slate-700 uppercase tracking-wide">Coach's Read</h2>
          </div>
          <button
            onClick={generateMyInsight}
            disabled={generatingInsight}
            className="flex items-center gap-1.5 text-xs font-bold text-yellow-600 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-1.5 hover:bg-yellow-100 transition-colors disabled:opacity-50"
          >
            {generatingInsight ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {generatingInsight ? "Analyzing..." : myInsight ? "Refresh" : "Generate"}
          </button>
        </div>
        {myInsight ? (
          <CoachInsightCard insight={myInsight} />
        ) : (
          <Card>
            <CardContent className="p-5 flex items-center gap-3">
              <Brain className="w-8 h-8 text-slate-300 shrink-0" />
              <div>
                <div className="text-sm font-bold text-slate-700">No coaching read yet</div>
                <div className="text-xs text-slate-400">Complete a few daily checkouts and DriveMetric will start learning your patterns. Tap Generate for your first read.</div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* 5 — ATTACK PLAN */}
      <ErrorBoundary fallback={<div className="bg-red-50 border border-red-300 rounded-xl p-4 text-sm font-bold text-red-700">⚠️ Attack Plan Feedback failed to load</div>}>
        <AttackPlanFeedback repName={repName} todaySub={todaySub} />
      </ErrorBoundary>

      {/* 6 — ASK COACH */}
      <div ref={askCoachRef} id="ask-coach" className="scroll-mt-4">
        <ErrorBoundary fallback={<div className="bg-red-50 border border-red-300 rounded-xl p-4 text-sm font-bold text-red-700">⚠️ Ask Coach failed to load</div>}>
          <AskCoach repName={repName} />
        </ErrorBoundary>
      </div>

      {/* 7 — Monthly pace */}
      <PaceSpeedometer
        unitsSold={monthSales}
        monthlyGoal={monthlyGoal}
        daysElapsed={paceElapsed}
        totalDays={paceTotal}
      />

      {/* 8 — Sales funnel */}
      <SuccessFunnel
        calls={monthCalls}
        testDrives={monthTestDrives}
        sales={monthSales}
      />

      {/* 9 — Win feed */}
      <WinFeed
        sales={mySales}
        submissions={allSubs}
        maxItems={6}
      />

      {/* Coaching history timeline */}
      <CoachingHistory repName={repName} />

      {/* 10 — Historical stats / reports */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard title="Cars Sold MTD" value={monthSales} icon={<Car className="w-8 h-8" />} color="text-green-700" />
        <StatCard title="Avg Daily Score" value={avgScore} icon={<ClipboardCheck className="w-8 h-8" />} />
        <StatCard title="Calls MTD" value={totals.calls} icon={<Phone className="w-8 h-8" />} />
        <StatCard title="Appts MTD" value={totals.appts} icon={<CalendarCheck className="w-8 h-8" />} />
      </div>

      {last7.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Last 7 Days — Daily Score</CardTitle>
            <span className="text-xs text-slate-500 font-semibold select-none">
              {last7.length}/{workingDays7} working days{workingDays7 < 7 ? ` · ${7 - workingDays7} off` : ""}
            </span>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={last7} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" name="Score" fill="#1e293b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {allSubs.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">My Past Reports</CardTitle>
            {allSubs.length > 10 && (
              <button onClick={() => setShowAll(v => !v)} className="text-xs text-slate-500 underline">
                {showAll ? "Show less" : `View all ${allSubs.length}`}
              </button>
            )}
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[...allSubs]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, showAll ? undefined : 10)
                .map(s => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSub(s)}
                  className="w-full flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm hover:bg-slate-50 transition-colors text-left"
                >
                  <span className="font-semibold text-slate-700">{s.date}</span>
                  <div className="flex items-center gap-3 text-slate-500 text-xs">
                    <span>{s.callsMade ?? 0} calls</span>
                    <span>{s.appointmentsBooked ?? 0} appts</span>
                    {s.soldCarToday && <span className="text-green-700 font-bold">🚗 Sold</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                      s.status === "Green" ? "bg-green-100 text-green-800"
                      : s.status === "Yellow" ? "bg-amber-100 text-amber-800"
                      : "bg-red-100 text-red-800"
                    }`}>{s.score} pts</span>
                    <ChevronRight className="w-3 h-3 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {allSubs.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center space-y-2">
            <div className="text-sm font-black text-slate-700">No checkouts yet</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto select-text">Your first daily checkout takes 60 seconds. Finish it now and DriveMetric starts tracking your pace, wins, and coaching.</p>
            <button onClick={() => navigate("/submit")} className="bg-black text-white text-xs font-black px-4 py-2 rounded-lg hover:bg-slate-800 transition-colors">Finish Checkout</button>
          </CardContent>
        </Card>
      )}

      {selectedSub && <MySubmissionDetail submission={selectedSub} onClose={() => setSelectedSub(null)} />}

      <AnimatePresence>
        {celebration && (
          <SuccessCelebration
            rep={repName}
            milestoneKey={celebration.milestoneKey}
            stats={celebration.stats}
            onClose={() => setCelebration(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}