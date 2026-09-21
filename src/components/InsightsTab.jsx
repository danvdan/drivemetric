import { useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from "recharts";
import { TrendingUp, ArrowRight } from "lucide-react";
import { localDateString } from "@/lib/localDate";

function FunnelStep({ label, value, pct, isFirst }) {
  return (
    <div className="flex items-center gap-2">
      {!isFirst && <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />}
      <div className={`flex-1 rounded-xl p-3 text-center ${isFirst ? "bg-black text-white" : "bg-slate-100"}`}>
        <div className={`text-2xl font-black ${isFirst ? "text-white" : "text-slate-800"}`}>{value}</div>
        <div className={`text-xs font-semibold ${isFirst ? "text-slate-300" : "text-slate-500"}`}>{label}</div>
        {pct !== null && (
          <div className={`text-xs mt-0.5 font-bold ${pct >= 20 ? "text-green-600" : pct >= 10 ? "text-amber-500" : "text-red-500"}`}>
            {pct}% conv.
          </div>
        )}
      </div>
    </div>
  );
}

export default function InsightsTab({ last7Subs }) {
  const last7Start = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return localDateString(d);
  }, []);

  const last30Start = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return localDateString(d);
  }, []);

  // Units sold come from non-voided CarSale records (source of truth).
  const { data: last7Sales = [] } = useQuery({
    queryKey: ["carSales", "last7", "insights"],
    queryFn: async () => {
      const all = await base44.entities.CarSale.list("-date", 500);
      return all.filter((s) => !s.voided && s.date >= last7Start);
    },
  });

  const last7SalesByIdentity = useMemo(() => {
    const m = {};
    last7Sales.forEach((s) => {
      const k = s.user_id ? `u:${s.user_id}` : `n:${(s.salesperson || "").toLowerCase().trim()}`;
      m[k] = (m[k] || 0) + 1;
    });
    return m;
  }, [last7Sales]);

  const { data: last30Subs = [] } = useQuery({
    queryKey: ["endOfDaySubmissions", "last30"],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 1000);
      return all.filter((s) => s.date >= last30Start);
    },
  });

  // Conversion funnel (last 7 days, team totals)
  const funnel = useMemo(() => {
    const calls = last7Subs.reduce((a, s) => a + (Number(s.callsMade) || 0), 0);
    const appts = last7Subs.reduce((a, s) => a + (Number(s.appointmentsBooked) || 0), 0);
    const drives = last7Subs.reduce((a, s) => a + (Number(s.testDrives) || 0), 0);
    const sold = last7Sales.length;
    return { calls, appts, drives, sold };
  }, [last7Subs, last7Sales]);

  // Efficiency table per person (last 7 days)
  const efficiencyData = useMemo(() => {
    const map = {};
    last7Subs.forEach((s) => {
      const key = s.user_id ? `u:${s.user_id}` : `n:${(s.salesperson || "").toLowerCase().trim()}`;
      if (!map[key]) map[key] = { name: s.salesperson, user_id: s.user_id || null, calls: 0, appts: 0, drives: 0, sold: 0 };
      map[key].calls += Number(s.callsMade) || 0;
      map[key].appts += Number(s.appointmentsBooked) || 0;
      map[key].drives += Number(s.testDrives) || 0;
    });
    for (const [key, p] of Object.entries(map)) {
      p.sold = last7SalesByIdentity[key] || 0;
    }
    return Object.values(map).map((p) => ({
      ...p,
      apptRate: p.calls > 0 ? Math.round((p.appts / p.calls) * 100) : 0,
      driveRate: p.appts > 0 ? Math.round((p.drives / p.appts) * 100) : 0,
    })).sort((a, b) => b.apptRate - a.apptRate);
  }, [last7Subs, last7SalesByIdentity]);

  // Checklist weak spots (last 30 days)
  const checklistStats = useMemo(() => {
    const total = last30Subs.length;
    if (total === 0) return [];
    const items = [
      { key: "tasksCompleted", label: "Tasks Completed" },
      { key: "hotCustomersFollowedUp", label: "Hot Customers Followed Up" },
      { key: "tomorrowsDeliveriesChecked", label: "Tomorrow's Deliveries Checked" },
      { key: "appointmentsBookedInMarket", label: "Appts Booked in Market" },
      { key: "vehiclesParked", label: "Vehicles Parked" },
    ];
    return items.map(({ key, label }) => {
      const count = last30Subs.filter((s) => s[key]).length;
      const pct = Math.round((count / total) * 100);
      return { label, pct, count, total };
    }).sort((a, b) => a.pct - b.pct);
  }, [last30Subs]);

  // Score trend (last 14 days, team daily average)
  const scoreTrend = useMemo(() => {
    const map = {};
    last30Subs.slice(0, 14 * 10).forEach((s) => {
      if (!map[s.date]) map[s.date] = { scores: [] };
      if (s.score != null) map[s.date].scores.push(Number(s.score));
    });
    return Object.entries(map)
      .map(([date, { scores }]) => ({
        date: date.slice(5), // MM-DD
        avg: scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
  }, [last30Subs]);

  return (
    <div className="space-y-6">
      {/* Conversion Funnel */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4" /> Team Conversion Funnel — Last 7 Days
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-1 flex-wrap">
            <FunnelStep label="Calls Made" value={funnel.calls} pct={null} isFirst={true} />
            <FunnelStep
              label="Appts Booked"
              value={funnel.appts}
              pct={funnel.calls > 0 ? Math.round((funnel.appts / funnel.calls) * 100) : 0}
              isFirst={false}
            />
            <FunnelStep
              label="Test Drives"
              value={funnel.drives}
              pct={funnel.appts > 0 ? Math.round((funnel.drives / funnel.appts) * 100) : 0}
              isFirst={false}
            />
            <FunnelStep
              label="Cars Sold"
              value={funnel.sold}
              pct={funnel.drives > 0 ? Math.round((funnel.sold / funnel.drives) * 100) : 0}
              isFirst={false}
            />
          </div>
        </CardContent>
      </Card>

      {/* Score Trend */}
      {scoreTrend.length > 1 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Team Avg Score — Last 14 Days</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={scoreTrend} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${v} pts`, "Avg Score"]} />
                <Line type="monotone" dataKey="avg" stroke="#1e293b" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Efficiency per person */}
      {efficiencyData.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Efficiency by Salesperson — Last 7 Days</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left bg-slate-50">
                  <th className="p-3">Name</th>
                  <th className="p-3">Calls</th>
                  <th className="p-3">Appts</th>
                  <th className="p-3 text-green-700">Appt/Call %</th>
                  <th className="p-3">Drives</th>
                  <th className="p-3 text-blue-700">Drive/Appt %</th>
                  <th className="p-3">Sold</th>
                </tr>
              </thead>
              <tbody>
                {efficiencyData.map((p) => (
                  <tr key={p.name} className="border-b hover:bg-slate-50">
                    <td className="p-3 font-bold">{p.name}</td>
                    <td className="p-3">{p.calls}</td>
                    <td className="p-3">{p.appts}</td>
                    <td className="p-3">
                      <span className={`font-bold ${p.apptRate >= 20 ? "text-green-700" : p.apptRate >= 10 ? "text-amber-600" : "text-red-600"}`}>
                        {p.apptRate}%
                      </span>
                    </td>
                    <td className="p-3">{p.drives}</td>
                    <td className="p-3">
                      <span className={`font-bold ${p.driveRate >= 50 ? "text-green-700" : p.driveRate >= 25 ? "text-amber-600" : "text-red-600"}`}>
                        {p.driveRate}%
                      </span>
                    </td>
                    <td className="p-3">{p.sold > 0 ? <span className="font-bold text-green-700">{p.sold} 🚗</span> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Checklist weak spots */}
      {checklistStats.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Checklist Completion — Last 30 Days</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {checklistStats.map(({ label, pct }) => (
              <div key={label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-slate-700">{label}</span>
                  <span className={`font-bold ${pct >= 80 ? "text-green-700" : pct >= 50 ? "text-amber-600" : "text-red-600"}`}>{pct}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div
                    className={`h-2.5 rounded-full transition-all ${pct >= 80 ? "bg-green-500" : pct >= 50 ? "bg-amber-400" : "bg-red-400"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            ))}
            <p className="text-xs text-slate-400 pt-1">Sorted worst → best. Red = needs attention.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}