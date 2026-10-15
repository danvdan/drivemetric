import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Phone, Car, ClipboardCheck, CarFront } from "lucide-react";

function identityKey(record) {
  if (record?.user_id) return `u:${record.user_id}`;
  const name = record?.full_name || record?.salesperson || "";
  return `n:${name.toLowerCase().trim()}`;
}

const MEDALS = ["🥇", "🥈", "🥉"];

export default function TeamLeaderboard({ monthSubs = [], monthSales = [], members = [] }) {
  const leaderboard = useMemo(() => {
    const map = {};

    // Initialize from team members so reps with zero activity still appear
    members.filter((m) => (m.role || "Sales Rep") === "Sales Rep").forEach((m) => {
      const key = identityKey(m);
      map[key] = {
        name: m.full_name,
        units: 0,
        calls: 0,
        testDrives: 0,
        appts: 0,
        totalScore: 0,
        days: 0,
        monthlyGoal: m.monthly_sales_goal || 0,
      };
    });

    // Aggregate daily submissions
    monthSubs.forEach((s) => {
      const key = identityKey(s);
      if (!map[key]) {
        map[key] = {
          name: s.salesperson, units: 0, calls: 0, testDrives: 0, appts: 0, totalScore: 0, days: 0, monthlyGoal: 0,
        };
      }
      map[key].calls += Number(s.callsMade) || 0;
      map[key].testDrives += Number(s.testDrives) || 0;
      map[key].appts += Number(s.appointmentsBooked) || 0;
      map[key].totalScore += Number(s.score) || 0;
      map[key].days += 1;
    });

    // Aggregate car sales
    monthSales.forEach((sale) => {
      const key = identityKey(sale);
      if (!map[key]) {
        map[key] = {
          name: sale.salesperson, units: 0, calls: 0, testDrives: 0, appts: 0, totalScore: 0, days: 0, monthlyGoal: 0,
        };
      }
      map[key].units += 1;
    });

    return Object.values(map)
      .map((r) => ({ ...r, avgScore: r.days > 0 ? Math.round(r.totalScore / r.days) : 0 }))
      .sort((a, b) => b.units - a.units || b.avgScore - a.avgScore);
  }, [monthSubs, monthSales, members]);

  if (leaderboard.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-slate-500 text-sm">
          No team activity yet this month.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="w-5 h-5 text-amber-500" />
          Monthly Leaderboard
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {leaderboard.map((rep, i) => {
          const goalPct = rep.monthlyGoal > 0 ? Math.min(100, Math.round((rep.units / rep.monthlyGoal) * 100)) : 0;
          return (
            <div
              key={rep.name + i}
              className={`rounded-xl border p-4 transition-all ${
                i === 0 ? "border-amber-300 bg-amber-50"
                : i === 1 ? "border-slate-300 bg-slate-50"
                : i === 2 ? "border-orange-200 bg-orange-50"
                : "border-slate-200 bg-white"
              }`}
            >
              {/* Top row: rank + name + units */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-black w-7 text-center">
                    {i < 3 ? MEDALS[i] : `${i + 1}`}
                  </span>
                  <span className="font-black text-sm">{rep.name}</span>
                  {rep.monthlyGoal > 0 && rep.units >= rep.monthlyGoal && (
                    <span className="text-xs bg-green-100 text-green-700 font-bold px-2 py-0.5 rounded-full">
                      🎯 Goal Hit
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Car className="w-4 h-4 text-green-600" />
                  <span className="text-2xl font-black text-green-700">{rep.units}</span>
                </div>
              </div>

              {/* Goal progress bar */}
              {rep.monthlyGoal > 0 && (
                <div className="mb-2">
                  <div className="flex justify-between text-xs text-slate-400 mb-0.5">
                    <span>Goal progress</span>
                    <span>{rep.units}/{rep.monthlyGoal}</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        goalPct >= 100 ? "bg-green-500" : goalPct >= 50 ? "bg-amber-400" : "bg-red-400"
                      }`}
                      style={{ width: `${goalPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Secondary stats */}
              <div className="flex gap-4 text-xs text-slate-500 flex-wrap">
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  <strong className="text-slate-700">{rep.calls}</strong> calls
                </span>
                <span className="flex items-center gap-1">
                  <CarFront className="w-3 h-3" />
                  <strong className="text-slate-700">{rep.testDrives}</strong> drives
                </span>
                <span className="flex items-center gap-1">
                  <ClipboardCheck className="w-3 h-3" />
                  <strong className="text-slate-700">{rep.avgScore}</strong> avg score
                </span>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}