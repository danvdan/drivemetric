import { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AlertTriangle, CheckCircle2, XCircle, Phone, Car, CalendarCheck, ClipboardCheck, MessageSquareWarning } from "lucide-react";

const SALESPEOPLE = [
  "CJ", "Ryan", "Kamal", "Mike", "Ghanim", "Emily", "Arkadii", "Keara", "Braiden"
];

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
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [weekAnchor, setWeekAnchor] = useState(todayString());
  const [activeTab, setActiveTab] = useState("daily");

  const { data: dailySubs = [], isLoading } = useQuery({
    queryKey: ["endOfDaySubmissions", selectedDate],
    queryFn: () => base44.entities.EndOfDaySubmission.filter({ date: selectedDate }),
  });

  const weekRange = getWeekRange(weekAnchor);

  const { data: allWeekSubs = [], isLoading: weekLoading } = useQuery({
    queryKey: ["endOfDaySubmissions", "week", weekRange.start, weekRange.end],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 500);
      return all.filter((s) => s.date >= weekRange.start && s.date <= weekRange.end);
    },
  });

  const missingPeople = SALESPEOPLE.filter(
    (p) => !dailySubs.find((s) => s.salesperson === p)
  );

  const totals = useMemo(() => dailySubs.reduce(
    (acc, s) => ({
      calls: acc.calls + (Number(s.callsMade) || 0),
      drives: acc.drives + (Number(s.testDrives) || 0),
      appts: acc.appts + (Number(s.appointmentsBooked) || 0),
      sold: acc.sold + (s.soldCarToday ? 1 : 0),
    }),
    { calls: 0, drives: 0, appts: 0, sold: 0 }
  ), [dailySubs]);

  const weeklySummary = useMemo(() => {
    const map = {};
    allWeekSubs.forEach((s) => {
      if (!map[s.salesperson]) {
        map[s.salesperson] = { tasksCompleted: 0, appointmentsBooked: 0, callsMade: 0, testDrives: 0, days: 0, cars: 0 };
      }
      if (s.tasksCompleted) map[s.salesperson].tasksCompleted += 1;
      map[s.salesperson].appointmentsBooked += Number(s.appointmentsBooked) || 0;
      map[s.salesperson].callsMade += Number(s.callsMade) || 0;
      map[s.salesperson].testDrives += Number(s.testDrives) || 0;
      map[s.salesperson].days += 1;
      if (s.soldCarToday) map[s.salesperson].cars += 1;
    });
    return Object.entries(map)
      .map(([name, d]) => ({ name, ...d }))
      .sort((a, b) => b.appointmentsBooked - a.appointmentsBooked);
  }, [allWeekSubs]);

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
        {["daily", "weekly"].map((tab) => (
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

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Submitted" value={dailySubs.length} icon={<CheckCircle2 className="w-8 h-8" />} color="text-green-700" />
            <StatCard title="Missing" value={missingPeople.length} icon={<XCircle className="w-8 h-8" />} color={missingPeople.length > 0 ? "text-red-600" : "text-slate-700"} />
            <StatCard title="Calls" value={totals.calls} icon={<Phone className="w-8 h-8" />} />
            <StatCard title="Appts Booked" value={totals.appts} icon={<CalendarCheck className="w-8 h-8" />} />
          </div>

          {missingPeople.length > 0 && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-700 text-base">
                  <AlertTriangle className="w-5 h-5" /> Missing Submissions
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {missingPeople.map((p) => (
                  <span key={p} className="bg-red-200 text-red-900 rounded-full px-3 py-1 text-sm font-bold">{p}</span>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Today's Submissions</CardTitle></CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-slate-400 py-4 text-center">Loading...</div>
              ) : dailySubs.length === 0 ? (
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
                      {[...dailySubs].sort((a, b) => (b.score || 0) - (a.score || 0)).map((s) => (
                        <tr key={s.id} className="border-b hover:bg-slate-50">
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

          {dailySubs.filter((s) => s.objections).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageSquareWarning className="w-5 h-5" /> Roadblocks / Objections
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {dailySubs.filter((s) => s.objections).map((s) => (
                  <div key={s.id} className="border rounded-xl p-4">
                    <div className="font-black text-sm">{s.salesperson}</div>
                    <div className="text-slate-600 mt-1 text-sm">{s.objections}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {dailySubs.filter((s) => s.tomorrowAttackPlan).length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Tomorrow's Attack Plans</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {dailySubs.filter((s) => s.tomorrowAttackPlan).map((s) => (
                  <div key={s.id} className="border rounded-xl p-4">
                    <div className="font-black text-sm">{s.salesperson}</div>
                    <div className="text-slate-600 mt-1 text-sm">{s.tomorrowAttackPlan}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}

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