import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import StatusBadge from "../components/StatusBadge";
import ScoreDisplay from "../components/ScoreDisplay";
import { ClipboardCheck, TrendingUp, Users, Car, Phone, Calendar, Loader2 } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const PIE_COLORS = ["#10b981", "#f59e0b", "#ef4444"];

export default function Dashboard() {
  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ["submissions"],
    queryFn: () => base44.entities.EndOfDaySubmission.list("-date", 200),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Stats
  const today = new Date().toISOString().split("T")[0];
  const todaySubs = submissions.filter(s => s.date === today);
  const avgScore = submissions.length ? Math.round(submissions.reduce((a, s) => a + (s.score || 0), 0) / submissions.length) : 0;
  const totalCars = submissions.filter(s => s.soldCarToday).length;
  const totalCalls = submissions.reduce((a, s) => a + (s.callsMade || 0), 0);
  const totalDrives = submissions.reduce((a, s) => a + (s.testDrives || 0), 0);
  const totalAppts = submissions.reduce((a, s) => a + (s.appointmentsBooked || 0), 0);

  // Score trend (last 14 entries)
  const scoreTrend = [...submissions]
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""))
    .slice(-14)
    .map(s => ({ date: s.date?.slice(5) || "?", score: s.score || 0, name: s.salesperson }));

  // Status distribution
  const statusCounts = { Green: 0, Yellow: 0, Red: 0 };
  submissions.forEach(s => { if (s.status) statusCounts[s.status]++; });
  const statusData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  // Leaderboard
  const leaderboard = {};
  submissions.forEach(s => {
    if (!s.salesperson) return;
    if (!leaderboard[s.salesperson]) leaderboard[s.salesperson] = { total: 0, count: 0, cars: 0 };
    leaderboard[s.salesperson].total += s.score || 0;
    leaderboard[s.salesperson].count++;
    if (s.soldCarToday) leaderboard[s.salesperson].cars++;
  });
  const leaders = Object.entries(leaderboard)
    .map(([name, d]) => ({ name, avg: Math.round(d.total / d.count), count: d.count, cars: d.cars }))
    .sort((a, b) => b.avg - a.avg);

  return (
    <div className="space-y-6 pb-10">
      {/* Hero */}
      <div className="relative rounded-2xl overflow-hidden">
        <img
          src="https://media.base44.com/images/public/6a1e081239cfda65cdc0dc19/c3b6e4e3d_generated_image.png"
          alt="Dashboard hero"
          className="w-full h-48 sm:h-56 object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent flex items-center">
          <div className="px-6 sm:px-10">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-white">
              Team Dashboard
            </h1>
            <p className="text-white/70 text-sm mt-1">
              {todaySubs.length} checkout{todaySubs.length !== 1 ? "s" : ""} today · {submissions.length} total
            </p>
            <Link to="/checkout">
              <Button className="mt-3 gap-2" size="sm">
                <ClipboardCheck className="h-4 w-4" /> New Checkout
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Avg Score", value: avgScore, icon: TrendingUp },
          { label: "Today", value: todaySubs.length, icon: Calendar },
          { label: "Cars Sold", value: totalCars, icon: Car },
          { label: "Calls", value: totalCalls, icon: Phone },
          { label: "Test Drives", value: totalDrives, icon: Car },
          { label: "Appts", value: totalAppts, icon: Users },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} className="hover:shadow-md transition-shadow">
            <CardContent className="pt-4 pb-3 px-4 flex flex-col items-center text-center">
              <Icon className="h-5 w-5 text-muted-foreground mb-1" />
              <span className="text-2xl font-bold font-heading">{value}</span>
              <span className="text-xs text-muted-foreground">{label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Score Trend</CardTitle></CardHeader>
          <CardContent>
            {scoreTrend.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No data yet — time to crush it!</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={scoreTrend}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,.1)" }}
                    formatter={(val, name, props) => [`${val}`, props.payload.name]}
                  />
                  <Area type="monotone" dataKey="score" stroke="#10b981" fill="url(#scoreGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Status Breakdown</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center">
            {submissions.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No submissions yet</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" paddingAngle={3}>
                      {statusData.map((entry, i) => (
                        <Cell key={entry.name} fill={PIE_COLORS[i]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, border: "none" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex gap-4 mt-2">
                  {statusData.map((s, i) => (
                    <div key={s.name} className="flex items-center gap-1.5 text-xs">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                      {s.name} ({s.value})
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard */}
      <Card>
        <CardHeader><CardTitle className="text-base">Leaderboard</CardTitle></CardHeader>
        <CardContent>
          {leaders.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-6">No submissions yet — who's checking out first?</p>
          ) : (
            <div className="space-y-3">
              {leaders.map((l, i) => (
                <div key={l.name} className="flex items-center gap-4 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                  <span className="font-heading text-lg font-bold text-muted-foreground w-8 text-center">
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{l.name}</p>
                    <p className="text-xs text-muted-foreground">{l.count} checkouts · {l.cars} cars sold</p>
                  </div>
                  <ScoreDisplay score={l.avg} size="sm" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}