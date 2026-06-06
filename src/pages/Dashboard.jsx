import { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AlertTriangle, CheckCircle2, XCircle, Phone, Car, CalendarCheck, ClipboardCheck, MessageSquareWarning, UserX } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import SubmissionModal from "@/components/SubmissionModal";
import InsightsTab from "@/components/InsightsTab";



function todayString() {
  return new Date().toISOString().split("T")[0];
}

function getWeekRange(dateStr) {
  const d = new Date(dateStr);
  const day = d.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = (dt) => dt.toISOString().split("T")[0];
  return { start: fmt(mon), end: fmt(sun) };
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
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [weekAnchor, setWeekAnchor] = useState(todayString());
  const [activeTab, setActiveTab] = useState("daily");
  const [staffFilter, setStaffFilter] = useState("all"); // "all" | "internet" | "floor"
  const [selectedSubmission, setSelectedSubmission] = useState(null);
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
      await base44.entities.DayOff.create({ date, salesperson: name });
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
    return d.toISOString().split("T")[0];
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



  const SALESPEOPLE = [
    "CJ", "Ryan", "Kamal", "Mike", "Ghanim", "Emily", "Arkadii", "Keara", "Braiden"
  ];

  const INTERNET_STAFF = new Set(["CJ", "Emily", "Mike", "Ryan"]);
  const FLOOR_STAFF = new Set(["Kamal", "Ghanim", "Arkadii", "Keara", "Braiden"]);

  const offToday = getDaysOffForDate();

  const filterByStaff = (subs) => {
    if (staffFilter === "internet") return subs.filter((s) => INTERNET_STAFF.has(s.salesperson));
    if (staffFilter === "floor") return subs.filter((s) => FLOOR_STAFF.has(s.salesperson));
    return subs;
  };

  const filteredDailySubs = useMemo(() => filterByStaff(dailySubs), [dailySubs, staffFilter]);
  const filteredLast7Subs = useMemo(() => filterByStaff(last7Subs), [last7Subs, staffFilter]);
  const filteredWeekSubs = useMemo(() => filterByStaff(allWeekSubs), [allWeekSubs, staffFilter]);

  const chartData = useMemo(() => {
    const map = {};
    filteredLast7Subs.forEach((s) => {
      if (!map[s.salesperson]) map[s.salesperson] = { name: s.salesperson, tasks: 0, appointments: 0 };
      if (s.tasksCompleted) map[s.salesperson].tasks += 1;
      map[s.salesperson].appointments += Number(s.appointmentsBooked) || 0;
    });
    return Object.values(map).sort((a, b) => b.appointments - a.appointments);
  }, [filteredLast7Subs]);

  const filteredSalespeople = useMemo(() => {
    if (staffFilter === "internet") return SALESPEOPLE.filter((p) => INTERNET_STAFF.has(p));
    if (staffFilter === "floor") return SALESPEOPLE.filter((p) => FLOOR_STAFF.has(p));
    return SALESPEOPLE;
  }, [staffFilter]);

  const missingSubmissions = useMemo(() => {
    const submitted = new Set(filteredDailySubs.map((s) => s.salesperson));
    return filteredSalespeople.filter((p) => !submitted.has(p) && !offToday.has(p));
  }, [filteredDailySubs, daysOffRecords, filteredSalespeople]);

  const totals = useMemo(() => filteredDailySubs.reduce(
    (acc, s) => ({
      calls: acc.calls + (Number(s.callsMade) || 0),
      drives: acc.drives + (Number(s.testDrives) || 0),
      appts: acc.appts + (Number(s.appointmentsBooked) || 0),
      sold: acc.sold + (s.soldCarToday ? 1 : 0),
    }),
    { calls: 0, drives: 0, appts: 0, sold: 0 }
  ), [filteredDailySubs]);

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
      if (!map[s.salesperson]) {
        map[s.salesperson] = { tasksCompleted: 0, appointmentsBooked: 0, callsMade: 0, testDrives: 0, days: 0, cars: 0, totalScore: 0, goalDays: 0, goalSet: 0 };
      }
      if (s.tasksCompleted) map[s.salesperson].tasksCompleted += 1;
      map[s.salesperson].appointmentsBooked += Number(s.appointmentsBooked) || 0;
      map[s.salesperson].callsMade += Number(s.callsMade) || 0;
      map[s.salesperson].testDrives += Number(s.testDrives) || 0;
      map[s.salesperson].days += 1;
      if (s.soldCarToday) map[s.salesperson].cars += 1;
      map[s.salesperson].totalScore += Number(s.score) || 0;
      if (s.dailySalesGoal > 0) {
        map[s.salesperson].goalSet += 1;
        if (s.soldCarToday) map[s.salesperson].goalDays += 1;
      }
    });
    return Object.entries(map)
      .map(([name, d]) => ({ name, ...d }))
      .sort((a, b) => b.totalScore - a.totalScore);
  }, [filteredWeekSubs]);

  if (user && user.role !== "admin") return <Navigate to="/my-dashboard" replace />;

  return (
    <div className="space-y-6 pb-16">
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <ClipboardCheck className="w-8 h-8" />
          <div>
            <h1 className="text-2xl font-black">Manager Dashboard</h1>
            <p className="text-slate-300 text-sm">Track the team's daily activity and weekly performance.</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {["daily", "weekly", "insights"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-full font-bold text-sm capitalize transition-all ${
              activeTab === tab ? "bg-black text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Staff filter */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Staff:</span>
        {[["all", "All"], ["internet", "🌐 Internet"], ["floor", "🏢 Floor"]].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setStaffFilter(val)}
            className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${
              staffFilter === val ? "bg-black text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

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
            <StatCard title="Submitted" value={dailySubs.length} icon={<CheckCircle2 className="w-8 h-8" />} color="text-green-700" />
            <StatCard title="Calls" value={totals.calls} icon={<Phone className="w-8 h-8" />} />
            <StatCard title="Appts Booked" value={totals.appts} icon={<CalendarCheck className="w-8 h-8" />} />
          </div>

          {(missingSubmissions.length > 0 || offToday.size > 0) && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-red-700 text-base">
                  <UserX className="w-5 h-5" />
                  Missing Submissions ({missingSubmissions.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {missingSubmissions.length > 0 && (
                  <div>
                    <div className="flex flex-wrap gap-2">
                      {missingSubmissions.map((name) => (
                        <button
                          key={name}
                          onClick={() => toggleDayOff(selectedDate, name)}
                          title="Click to mark as Day Off"
                          className="px-3 py-1.5 rounded-full bg-white border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-100 transition-colors flex items-center gap-1.5"
                        >
                          {name}
                          <span className="text-xs text-red-400 font-normal">→ day off?</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-red-400 mt-2">
                      Click a name to mark them as off today — they'll be removed from this list.
                    </p>
                  </div>
                )}

                {offToday.size > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Marked as Day Off</div>
                    <div className="flex flex-wrap gap-2">
                      {[...offToday].map((name) => (
                        <button
                          key={name}
                          onClick={() => toggleDayOff(selectedDate, name)}
                          title="Click to remove day off"
                          className="px-3 py-1.5 rounded-full bg-slate-200 border border-slate-300 text-slate-600 text-sm font-semibold hover:bg-slate-300 transition-colors flex items-center gap-1.5"
                        >
                          🏖️ {name}
                          <span className="text-xs text-slate-400 font-normal">✕</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Today's Submissions</CardTitle></CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-slate-400 py-4 text-center">Loading...</div>
              ) : filteredDailySubs.length === 0 ? (
                <div className="text-slate-400 py-4 text-center">No submissions for this date.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left bg-slate-50">
                        <th className="p-3">Name</th>
                        <th className="p-3">Score</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Calls</th>
                        <th className="p-3">Drives</th>
                        <th className="p-3">Appts</th>
                        <th className="p-3">Sold</th>
                        <th className="p-3">Help?</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...filteredDailySubs].sort((a, b) => (b.score || 0) - (a.score || 0)).map((s) => (
                        <tr key={s.id} className="border-b hover:bg-slate-50 cursor-pointer" onClick={() => setSelectedSubmission(s)}>
                          <td className="p-3 font-bold">{s.salesperson}</td>
                          <td className="p-3 font-semibold">{s.score ?? "—"}</td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                              s.status === "Green" ? "bg-green-100 text-green-800"
                              : s.status === "Yellow" ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-800"
                            }`}>{s.status}</span>
                          </td>
                          <td className="p-3">{s.callsMade ?? "—"}</td>
                          <td className="p-3">{s.testDrives ?? "—"}</td>
                          <td className="p-3">{s.appointmentsBooked ?? "—"}</td>
                          <td className="p-3">{s.soldCarToday ? "✅" : "—"}</td>
                          <td className="p-3">{s.managerHelpNeeded ? "🚨 Yes" : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {filteredDailySubs.filter((s) => s.objections).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageSquareWarning className="w-5 h-5" /> Roadblocks / Objections
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {filteredDailySubs.filter((s) => s.objections).map((s) => (
                  <div key={s.id} className="border rounded-xl p-4">
                    <div className="font-black text-sm">{s.salesperson}</div>
                    <div className="text-slate-600 mt-1 text-sm">{s.objections}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {filteredDailySubs.filter((s) => s.tomorrowAttackPlan).length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Tomorrow's Attack Plans</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {filteredDailySubs.filter((s) => s.tomorrowAttackPlan).map((s) => (
                  <div key={s.id} className="border rounded-xl p-4">
                    <div className="font-black text-sm">{s.salesperson}</div>
                    <div className="text-slate-600 mt-1 text-sm">{s.tomorrowAttackPlan}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {filteredDailySubs.filter((s) => s.dailySalesGoal > 0).length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Daily Sales Goal Progress</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {filteredDailySubs.filter((s) => s.dailySalesGoal > 0).map((s) => {
                  const sold = s.soldCarToday ? 1 : 0;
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
              <CardHeader><CardTitle className="text-base">Last 7 Days - Tasks and Appointments by Salesperson</CardTitle></CardHeader>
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

      <SubmissionModal submission={selectedSubmission} onClose={() => setSelectedSubmission(null)} onDelete={(id) => deleteSubmission.mutate(id)} />

      {activeTab === "insights" && <InsightsTab last7Subs={filteredLast7Subs} />}

      {activeTab === "weekly" && (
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
                    <div key={row.name} className={`rounded-xl border p-4 ${i === 0 ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white"}`}>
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