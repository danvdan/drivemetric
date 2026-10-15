import { useState, useMemo, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { useAuth } from "@/lib/AuthContext";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Phone, CalendarCheck, ClipboardCheck, MessageSquareWarning } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import SubmissionModal from "@/components/SubmissionModal";
import InsightsTab from "@/components/InsightsTab";
import DailyRoster from "@/components/DailyRoster";
import FollowUpList from "@/components/FollowUpList";
import SubmissionTracker from "@/components/SubmissionTracker";
import HighFiveFeed from "@/components/HighFiveFeed";
import TeamLeaderboard from "@/components/team/TeamLeaderboard";
import TeamActivityTrends from "@/components/team/TeamActivityTrends";
import { useManagerCommandData } from "@/hooks/useManagerCommandData";
import ManagerCockpit from "@/components/manager/ManagerCockpit";
import NeedsAttention from "@/components/manager/NeedsAttention";
import CoachNowModal from "@/components/manager/CoachNowModal";
import TeamHeatMap from "@/components/manager/TeamHeatMap";
import AttackPlanSummary from "@/components/manager/AttackPlanSummary";
import CheckoutAccountability from "@/components/manager/CheckoutAccountability";
import UsageAnalytics from "@/components/manager/UsageAnalytics";



import { localDateString, parseLocalDate } from "@/lib/localDate";
import { repIdentityKey } from "@/lib/repIdentity";

function todayString() {
  return localDateString();
}

function getWeekRange(dateStr) {
  const d = parseLocalDate(dateStr);
  const day = d.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  return { start: localDateString(mon), end: localDateString(sun) };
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

export default function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["endOfDaySubmissions"] });
    queryClient.invalidateQueries({ queryKey: ["daysOff"] });
  }, [queryClient]);

  const { pullY, triggered } = usePullToRefresh(handleRefresh);
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [weekAnchor, setWeekAnchor] = useState(todayString());
  const [activeTab, setActiveTab] = useState("command");
  
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [coachRep, setCoachRep] = useState(null);
  const commandData = useManagerCommandData();
  const { data: daysOffRecords = [], refetch: refetchDaysOff } = useQuery({
    queryKey: ["daysOff", selectedDate],
    queryFn: () => base44.entities.DayOff.filter({ date: selectedDate }),
  });

  const getDaysOffForDate = () => new Set(daysOffRecords.map((r) => r.salesperson));

  const toggleDayOff = async (date, name) => {
    const existing = daysOffRecords.find((r) => r.salesperson === name && r.date === date);
    if (existing) {
      await base44.entities.DayOff.delete(existing.id);
    } else {
      const member = members.find((m) => m.full_name === name);
      await base44.entities.DayOff.create({
        date,
        salesperson: name,
        dealership_id: user?.dealership_id,
        user_id: member?.user_id || null,
      });
    }
    refetchDaysOff();
  };

  const deleteSubmission = useMutation({
    mutationFn: (id) => base44.entities.EndOfDaySubmission.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["endOfDaySubmissions"] }),
  });

  const { data: dailySubs = [], isLoading } = useQuery({
    queryKey: ["endOfDaySubmissions", selectedDate],
    queryFn: () => base44.entities.EndOfDaySubmission.filter({ date: selectedDate }),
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
      return all.filter((s) => s.date >= last7Start);
    },
  });

  const weekRange = getWeekRange(weekAnchor);

  const { data: allWeekSubs = [], isLoading: weekLoading } = useQuery({
    queryKey: ["endOfDaySubmissions", "week", weekRange.start, weekRange.end],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 500);
      return all.filter((s) => s.date >= weekRange.start && s.date <= weekRange.end);
    },
  });

  const monthStart = useMemo(() => {
    const d = new Date();
    return localDateString(new Date(d.getFullYear(), d.getMonth(), 1));
  }, []);

  const { data: monthSales = [] } = useQuery({
    queryKey: ["carSales", "month", monthStart],
    queryFn: async () => {
      const all = await base44.entities.CarSale.list("-date", 500);
      return all.filter((s) => !s.voided && s.date >= monthStart && s.dealership_id === user?.dealership_id);
    },
  });

  const { data: monthSubs = [] } = useQuery({
    queryKey: ["endOfDaySubmissions", "month", monthStart],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 500);
      return all.filter((s) => s.date >= monthStart && s.dealership_id === user?.dealership_id);
    },
  });

  // Non-voided CarSale records are the source of truth for units sold.
  const { data: dailySales = [] } = useQuery({
    queryKey: ["carSales", "day", selectedDate],
    queryFn: async () => {
      const all = await base44.entities.CarSale.list("-date", 500);
      return all.filter((s) => !s.voided && s.date === selectedDate && s.dealership_id === user?.dealership_id);
    },
  });

  const { data: weekSales = [] } = useQuery({
    queryKey: ["carSales", "week", weekRange.start, weekRange.end],
    queryFn: async () => {
      const all = await base44.entities.CarSale.list("-date", 500);
      return all.filter((s) => !s.voided && s.date >= weekRange.start && s.date <= weekRange.end && s.dealership_id === user?.dealership_id);
    },
  });

  const dailySalesByIdentity = useMemo(() => {
    const m = {};
    dailySales.forEach((s) => { const k = repIdentityKey(s); m[k] = (m[k] || 0) + 1; });
    return m;
  }, [dailySales]);

  const weekSalesByIdentity = useMemo(() => {
    const m = {};
    weekSales.forEach((s) => { const k = repIdentityKey(s); m[k] = (m[k] || 0) + 1; });
    return m;
  }, [weekSales]);

  const weekSaleDaySet = useMemo(() => {
    const s = new Set();
    weekSales.forEach((sale) => { s.add(`${repIdentityKey(sale)}|${sale.date}`); });
    return s;
  }, [weekSales]);

  const { members } = useTeamMembers();
  const salesMembers = useMemo(() => members.filter((m) => (m.role || "Sales Rep") === "Sales Rep"), [members]);
  const SALESPEOPLE = useMemo(() => salesMembers.map((m) => m.full_name), [salesMembers]);

  const offToday = getDaysOffForDate();

  const filteredDailySubs = useMemo(() => dailySubs, [dailySubs]);
  const filteredLast7Subs = useMemo(() => last7Subs, [last7Subs]);
  const filteredWeekSubs = useMemo(() => allWeekSubs, [allWeekSubs]);

  const chartData = useMemo(() => {
    const map = {};
    filteredLast7Subs.forEach((s) => {
      if (!map[s.salesperson]) map[s.salesperson] = { name: s.salesperson, tasks: 0, appointments: 0 };
      if (s.tasksCompleted) map[s.salesperson].tasks += 1;
      map[s.salesperson].appointments += Number(s.appointmentsBooked) || 0;
    });
    return Object.values(map).sort((a, b) => b.appointments - a.appointments);
  }, [filteredLast7Subs]);

  const filteredSalespeople = SALESPEOPLE;

  // Units sold today come from non-voided CarSale records, not the soldCarToday flag.
  const totals = useMemo(() => ({
    calls: filteredDailySubs.reduce((a, s) => a + (Number(s.callsMade) || 0), 0),
    drives: filteredDailySubs.reduce((a, s) => a + (Number(s.testDrives) || 0), 0),
    appts: filteredDailySubs.reduce((a, s) => a + (Number(s.appointmentsBooked) || 0), 0),
    sold: dailySales.length,
  }), [filteredDailySubs, dailySales]);

  const weeklyApptChart = useMemo(() => {
    const map = {};
    filteredWeekSubs.forEach((s) => {
      if (!map[s.salesperson]) map[s.salesperson] = { name: s.salesperson, appointments: 0 };
      map[s.salesperson].appointments += Number(s.appointmentsBooked) || 0;
    });
    return Object.values(map).sort((a, b) => b.appointments - a.appointments);
  }, [filteredWeekSubs]);

  const weeklySummary = useMemo(() => {
    const map = {};
    filteredWeekSubs.forEach((s) => {
      const key = repIdentityKey(s);
      if (!map[key]) {
        map[key] = { name: s.salesperson, user_id: s.user_id || null, tasksCompleted: 0, appointmentsBooked: 0, callsMade: 0, testDrives: 0, days: 0, cars: 0, totalScore: 0, goalDays: 0, goalSet: 0 };
      }
      if (s.tasksCompleted) map[key].tasksCompleted += 1;
      map[key].appointmentsBooked += Number(s.appointmentsBooked) || 0;
      map[key].callsMade += Number(s.callsMade) || 0;
      map[key].testDrives += Number(s.testDrives) || 0;
      map[key].days += 1;
      map[key].totalScore += Number(s.score) || 0;
      if (s.dailySalesGoal > 0) {
        map[key].goalSet += 1;
        if (weekSaleDaySet.has(`${key}|${s.date}`)) map[key].goalDays += 1;
      }
    });
    for (const [key, d] of Object.entries(map)) {
      d.cars = weekSalesByIdentity[key] || 0;
    }
    return Object.values(map).sort((a, b) => b.totalScore - a.totalScore);
  }, [filteredWeekSubs, weekSalesByIdentity, weekSaleDaySet]);

  if (user && user.role !== "admin") return <Navigate to="/my-dashboard" replace />;

  return (
    <div className="space-y-6 pb-16">
      <PullToRefreshIndicator pullY={pullY} triggered={triggered} />
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <h1 className="text-lg font-black text-slate-900">Manager Floor</h1>
          <p className="text-xs text-slate-400">Know the numbers. Make the move.</p>
        </div>
        <div className="shrink-0 rounded-full bg-black text-white px-3 py-1.5 text-[11px] font-black">
          {commandData.floorStats?.pulseFresh || 0}/{commandData.floorStats?.expectedToday || 0} LIVE
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" style={{ scrollbarWidth: 'none' }}>
        {["command", "daily", "performance", "history"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-full font-bold text-sm capitalize transition-all shrink-0 whitespace-nowrap ${
              activeTab === tab ? "bg-black text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Team filter removed — now using dynamic TeamMember data */}

      {activeTab === "command" && (
        <div className="space-y-6">
          {commandData.members.length === 0 && (
            <div className="text-center text-slate-400 py-8 text-sm">Loading your command centre…</div>
          )}
          <ManagerCockpit
            floorStats={commandData.floorStats}
            attentionList={commandData.attentionList}
            heatMap={commandData.heatMap}
            summaryContext={commandData.summaryContext}
            onCoach={(name) => setCoachRep(name)}
          />
          <NeedsAttention attentionList={commandData.attentionList} onCoach={(name) => setCoachRep(name)} />
          <AttackPlanSummary summary={commandData.attackPlanSummary} />
          <CheckoutAccountability checkoutStatus={commandData.checkoutStatus} nearEod={commandData.nearEod} />
          <TeamHeatMap heatMap={commandData.heatMap} onSelect={(name) => setCoachRep(name)} />
          <CoachNowModal
            repName={coachRep}
            data={coachRep ? commandData.byRep[coachRep] : null}
            open={!!coachRep}
            onClose={() => setCoachRep(null)}
            onSent={() => queryClient.invalidateQueries({ queryKey: ["coachingReplies"] })}
          />
        </div>
      )}

      {activeTab === "daily" && (
        <>
          <Card>
            <CardContent className="pt-6">
              <label className="text-sm font-semibold text-slate-600 block mb-2">Select Date</label>
              <Input
                type="date"
                className="max-w-xs"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <StatCard title="Submitted" value={`${filteredDailySubs.length}/${filteredSalespeople.filter(p => !offToday.has(p)).length}`} icon={<ClipboardCheck className="w-8 h-8" />} color="text-green-700" />

            <StatCard title="Calls" value={totals.calls} icon={<Phone className="w-8 h-8" />} />
            <StatCard title="Appts Booked" value={totals.appts} icon={<CalendarCheck className="w-8 h-8" />} />
          </div>

          <HighFiveFeed sales={monthSales} title="🔥 Team High-Fives" maxItems={5} isAdmin={true} />

          <FollowUpList
            salespeople={filteredSalespeople}
            submissions={filteredDailySubs}
            daysOff={offToday}
            selectedDate={selectedDate}
          />

          <DailyRoster
            salespeople={filteredSalespeople}
            members={members}
            submissions={filteredDailySubs}
            daysOff={offToday}
            selectedDate={selectedDate}
            onToggleDayOff={toggleDayOff}
            onViewSubmission={setSelectedSubmission}
          />

          {filteredDailySubs.filter((s) => s.objections).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageSquareWarning className="w-5 h-5" /> 🚫 Deal Killers / Roadblocks
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {filteredDailySubs.filter((s) => s.objections).map((s) => (
                  <div key={s.id} className="border rounded-xl p-4">
                    <div className="font-black text-sm">{s.salesperson}</div>
                    <div className="select-text text-slate-600 mt-1 text-sm">{s.objections}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {filteredDailySubs.filter((s) => s.tomorrowAttackPlan).length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">⚡ Tomorrow's Attack Plans</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {filteredDailySubs.filter((s) => s.tomorrowAttackPlan).map((s) => (
                  <div key={s.id} className="border rounded-xl p-4">
                    <div className="font-black text-sm">{s.salesperson}</div>
                    <div className="select-text text-slate-600 mt-1 text-sm">{s.tomorrowAttackPlan}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {filteredDailySubs.filter((s) => s.dailySalesGoal > 0).length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">🎯 Pace to Target</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {filteredDailySubs.filter((s) => s.dailySalesGoal > 0).map((s) => {
                  const sold = dailySalesByIdentity[repIdentityKey(s)] || 0;
                  const goal = Number(s.dailySalesGoal) || 1;
                  const pct = Math.min(100, Math.round((sold / goal) * 100));
                  return (
                    <div key={s.id}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-bold">{s.salesperson}</span>
                        <span className="text-slate-500">{sold} / {goal} cars</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-3">
                        <div
                          className={`h-3 rounded-full transition-all ${pct >= 100 ? "bg-green-500" : pct >= 50 ? "bg-amber-400" : "bg-red-400"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 text-right">{pct}%</div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
          {chartData.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">📊 7-Day Activity — Winning the Day</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="tasks" name="Tasks Completed" fill="#1e293b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="appointments" name="Appts Booked" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {activeTab === "history" && (
        <>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 flex-wrap">
                <div>
                  <label className="text-sm font-semibold text-slate-600 block mb-2">Week of</label>
                  <Input
                    type="date"
                    className="max-w-xs"
                    value={weekAnchor}
                    onChange={(e) => setWeekAnchor(e.target.value)}
                  />
                </div>
                <div className="text-sm text-slate-400 mt-5">{weekRange.start} → {weekRange.end}</div>
              </div>
            </CardContent>
          </Card>

          <SubmissionTracker
            salespeople={filteredSalespeople}
            members={members}
            weekSubs={allWeekSubs}
            weekRange={weekRange}
          />
        </>
      )}

      {activeTab === "performance" && (
        <>
          <UsageAnalytics />
          <TeamLeaderboard monthSubs={monthSubs} monthSales={monthSales} members={salesMembers} />
          <TeamActivityTrends monthSubs={monthSubs} monthSales={monthSales} />
        </>
      )}

      <SubmissionModal submission={selectedSubmission} onClose={() => setSelectedSubmission(null)} onDelete={(id) => deleteSubmission.mutate(id)} />

      {activeTab === "performance" && <InsightsTab last7Subs={filteredLast7Subs} />}

      {activeTab === "history" && (
        <>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 flex-wrap">
                <div>
                  <label className="text-sm font-semibold text-slate-600 block mb-2">Week of</label>
                  <Input
                    type="date"
                    className="max-w-xs"
                    value={weekAnchor}
                    onChange={(e) => setWeekAnchor(e.target.value)}
                  />
                </div>
                <div className="text-sm text-slate-400 mt-5">{weekRange.start} → {weekRange.end}</div>
              </div>
            </CardContent>
          </Card>

          {weeklyApptChart.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Appointments Booked This Week</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={weeklyApptChart} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="appointments" name="Appts Booked" fill="#10b981" radius={[4, 4, 0, 0]} label={{ position: "top", fontSize: 12, fontWeight: "bold" }} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {weeklySummary.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Weekly Productivity Report</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {weeklySummary.map((row, i) => {
                  const goalPct = row.goalSet > 0 ? Math.round((row.goalDays / row.goalSet) * 100) : null;
                  const avgScore = row.days > 0 ? Math.round(row.totalScore / row.days) : 0;
                  return (
                    <div key={row.name} className={`rounded-xl border p-4 ${i === 0 ? "border-amber-300 bg-amber-50" : "border-border bg-card"}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {i === 0 && <span className="text-lg">🏆</span>}
                          <span className="font-black text-sm">{row.name}</span>
                          {row.goalSet > 0 && goalPct === 100 && <span className="text-xs bg-green-100 text-green-700 font-bold px-2 py-0.5 rounded-full">Goal Crusher</span>}
                        </div>
                        <span className="text-xl font-black">{row.totalScore} pts</span>
                      </div>
                      <div className="flex gap-4 text-xs text-slate-500 flex-wrap">
                        <span>Avg Score: <strong className="text-slate-700">{avgScore}/day</strong></span>
                        <span>Cars Sold: <strong className="text-slate-700">{row.cars}</strong></span>
                        {row.goalSet > 0 && (
                          <span>Goal Hit: <strong className={goalPct === 100 ? "text-green-700" : goalPct >= 50 ? "text-amber-600" : "text-red-600"}>{row.goalDays}/{row.goalSet} days ({goalPct}%)</strong></span>
                        )}
                        <span>Tasks: <strong className="text-slate-700">{row.tasksCompleted}/{row.days}</strong></span>
                      </div>
                      {row.goalSet > 0 && (
                        <div className="mt-2">
                          <div className="w-full bg-slate-100 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all ${goalPct === 100 ? "bg-green-500" : goalPct >= 50 ? "bg-amber-400" : "bg-red-400"}`}
                              style={{ width: `${goalPct}%` }}
                            />
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">Sales goal hit rate</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Weekly Summary by Salesperson</CardTitle></CardHeader>
            <CardContent>
              {weekLoading ? (
                <div className="text-slate-400 py-4 text-center">Loading...</div>
              ) : weeklySummary.length === 0 ? (
                <div className="text-slate-400 py-4 text-center">No submissions for this week.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left bg-slate-50">
                        <th className="p-3">Name</th>
                        <th className="p-3">Days In</th>
                        <th className="p-3">Tasks Done</th>
                        <th className="p-3">Total Appts</th>
                        <th className="p-3">Total Calls</th>
                        <th className="p-3">Test Drives</th>
                        <th className="p-3">Cars Sold</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weeklySummary.map((row) => (
                        <tr key={row.name} className="border-b hover:bg-slate-50">
                          <td className="p-3 font-bold">{row.name}</td>
                          <td className="p-3">{row.days}</td>
                          <td className="p-3">
                            <span className={`font-semibold ${row.tasksCompleted === row.days ? "text-green-700" : "text-amber-600"}`}>
                              {row.tasksCompleted}/{row.days}
                            </span>
                          </td>
                          <td className="p-3 font-semibold">{row.appointmentsBooked}</td>
                          <td className="p-3">{row.callsMade}</td>
                          <td className="p-3">{row.testDrives}</td>
                          <td className="p-3">{row.cars > 0 ? <span className="font-bold text-green-700">{row.cars} 🚗</span> : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}