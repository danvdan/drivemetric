import React, { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  ClipboardCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Phone,
  Car,
  CalendarCheck,
  MessageSquareWarning
} from "lucide-react";

const SALESPEOPLE = [
  "CJ",
  "Ryan",
  "Kamal",
  "Mike",
  "Ghanim",
  "Emily",
  "Arkadii",
  "Keara",
  "Braiden"
];

function todayString() {
  return new Date().toISOString().split("T")[0];
}

function StatCard({ title, value, icon }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-slate-500 font-semibold">{title}</div>
            <div className="text-3xl font-black">{value}</div>
          </div>
          <div className="text-slate-400">{React.cloneElement(icon, { className: "w-7 h-7" })}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function getWeekRange(dateStr) {
  const d = new Date(dateStr);
  const day = d.getDay();
  const diffToMon = (day === 0 ? -6 : 1 - day);
  const mon = new Date(d);
  mon.setDate(d.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = (dt) => dt.toISOString().split("T")[0];
  return { start: fmt(mon), end: fmt(sun) };
}

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [weekAnchor, setWeekAnchor] = useState(todayString());

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ["endOfDaySubmissions", selectedDate],
    queryFn: async () => {
      return await base44.entities.EndOfDaySubmission.filter({ date: selectedDate });
    }
  });

  const weekRange = getWeekRange(weekAnchor);

  const { data: allWeekSubs = [] } = useQuery({
    queryKey: ["endOfDaySubmissions", "week", weekRange.start, weekRange.end],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 500);
      return all.filter((s) => s.date >= weekRange.start && s.date <= weekRange.end);
    }
  });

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

  const submittedNames = submissions.map((s) => s.salesperson);
  const missingPeople = SALESPEOPLE.filter((person) => !submittedNames.includes(person));

  const totals = useMemo(() => {
    return submissions.reduce(
      (acc, item) => {
        acc.calls += Number(item.callsMade) || 0;
        acc.testDrives += Number(item.testDrives) || 0;
        acc.appointments += Number(item.appointmentsBooked) || 0;
        acc.sold += item.soldCarToday ? 1 : 0;
        acc.managerHelp += item.managerHelpNeeded ? 1 : 0;
        return acc;
      },
      { calls: 0, testDrives: 0, appointments: 0, sold: 0, managerHelp: 0 }
    );
  }, [submissions]);

  const redDays = submissions.filter((s) => s.status === "Red");
  const yellowDays = submissions.filter((s) => s.status === "Yellow");
  const greenDays = submissions.filter((s) => s.status === "Green");

  return (
    <div className="space-y-6 pb-10">
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <ClipboardCheck className="w-8 h-8" />
          <div>
            <h1 className="text-3xl font-black tracking-tight">
              End-of-Day Manager Dashboard
            </h1>
            <p className="text-slate-300">
              Who closed the day properly, who needs help, and what tomorrow needs.
            </p>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Select Date</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            type="date"
            className="max-w-xs"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-5 gap-4">
        <StatCard title="Submitted" value={submissions.length} icon={<CheckCircle2 />} />
        <StatCard title="Missing" value={missingPeople.length} icon={<XCircle />} />
        <StatCard title="Calls" value={totals.calls} icon={<Phone />} />
        <StatCard title="Test Drives" value={totals.testDrives} icon={<Car />} />
        <StatCard title="Appointments" value={totals.appointments} icon={<CalendarCheck />} />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card className="border-green-200">
          <CardHeader><CardTitle className="text-green-700">Green Days</CardTitle></CardHeader>
          <CardContent className="text-4xl font-black">{greenDays.length}</CardContent>
        </Card>
        <Card className="border-yellow-200">
          <CardHeader><CardTitle className="text-yellow-700">Yellow Days</CardTitle></CardHeader>
          <CardContent className="text-4xl font-black">{yellowDays.length}</CardContent>
        </Card>
        <Card className="border-red-200">
          <CardHeader><CardTitle className="text-red-700">Red Days</CardTitle></CardHeader>
          <CardContent className="text-4xl font-black">{redDays.length}</CardContent>
        </Card>
      </div>

      {missingPeople.length > 0 && (
        <Card className="border-red-300 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-800">
              <AlertTriangle className="w-5 h-5" />
              Missing Submissions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {missingPeople.map((person) => (
                <span key={person} className="bg-red-200 text-red-900 rounded-full px-3 py-1 text-sm font-bold">
                  {person}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Daily Submissions</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div>Loading...</div>
          ) : submissions.length === 0 ? (
            <div className="text-slate-500">No submissions yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="text-left p-3">Name</th>
                    <th className="text-left p-3">Score</th>
                    <th className="text-left p-3">Status</th>
                    <th className="text-left p-3">Calls</th>
                    <th className="text-left p-3">Test Drives</th>
                    <th className="text-left p-3">Appts</th>
                    <th className="text-left p-3">Sold</th>
                    <th className="text-left p-3">Needs Help</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions
                    .sort((a, b) => b.score - a.score)
                    .map((s) => (
                      <tr key={s.id} className="border-b">
                        <td className="p-3 font-bold">{s.salesperson}</td>
                        <td className="p-3">{s.score}</td>
                        <td className="p-3">
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                            s.status === "Green" ? "bg-green-100 text-green-800"
                            : s.status === "Yellow" ? "bg-yellow-100 text-yellow-800"
                            : "bg-red-100 text-red-800"
                          }`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="p-3">{s.callsMade}</td>
                        <td className="p-3">{s.testDrives}</td>
                        <td className="p-3">{s.appointmentsBooked}</td>
                        <td className="p-3">{s.soldCarToday ? "Yes" : "No"}</td>
                        <td className="p-3">{s.managerHelpNeeded ? "Yes" : "No"}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquareWarning className="w-5 h-5" />
            Roadblocks / Objections From Today
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {submissions.filter((s) => s.objections).length === 0 ? (
            <div className="text-slate-500">No objections logged yet.</div>
          ) : (
            submissions.filter((s) => s.objections).map((s) => (
              <div key={s.id} className="border rounded-xl p-4 bg-white">
                <div className="font-black">{s.salesperson}</div>
                <div className="text-slate-700 mt-1">{s.objections}</div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle>Weekly Summary</CardTitle>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-slate-500 font-medium">Week of</span>
              <Input
                type="date"
                className="max-w-[160px]"
                value={weekAnchor}
                onChange={(e) => setWeekAnchor(e.target.value)}
              />
              <span className="text-xs text-slate-400 whitespace-nowrap">
                {weekRange.start} → {weekRange.end}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {weeklySummary.length === 0 ? (
            <div className="text-slate-500">No submissions for this week yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="text-left p-3">Name</th>
                    <th className="text-left p-3">Days Submitted</th>
                    <th className="text-left p-3">Tasks Completed</th>
                    <th className="text-left p-3">Appts Booked</th>
                    <th className="text-left p-3">Calls Made</th>
                    <th className="text-left p-3">Test Drives</th>
                    <th className="text-left p-3">Cars Sold</th>
                  </tr>
                </thead>
                <tbody>
                  {weeklySummary.map((row) => (
                    <tr key={row.name} className="border-b hover:bg-slate-50">
                      <td className="p-3 font-bold">{row.name}</td>
                      <td className="p-3">{row.days}</td>
                      <td className="p-3">
                        <span className={`font-semibold ${row.tasksCompleted === row.days ? "text-green-700" : "text-amber-600"}`}>
                          {row.tasksCompleted} / {row.days}
                        </span>
                      </td>
                      <td className="p-3 font-semibold">{row.appointmentsBooked}</td>
                      <td className="p-3">{row.callsMade}</td>
                      <td className="p-3">{row.testDrives}</td>
                      <td className="p-3">{row.cars > 0 ? <span className="font-bold text-green-700">{row.cars} 🚗</span> : 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Manager Notes</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {submissions.filter((s) => s.notes).length === 0 ? (
            <div className="text-slate-500">No notes submitted yet.</div>
          ) : (
            submissions.filter((s) => s.notes).map((s) => (
              <div key={s.id} className="border rounded-xl p-4 bg-white">
                <div className="font-black">{s.salesperson}</div>
                <div className="text-slate-700 mt-1">{s.notes}</div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}