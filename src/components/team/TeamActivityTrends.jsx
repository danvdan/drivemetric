import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp } from "lucide-react";
import { localDateString } from "@/lib/localDate";

export default function TeamActivityTrends({ monthSubs = [], monthSales = [] }) {
  const chartData = useMemo(() => {
    // Build last 14 days
    const dates = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(localDateString(d));
    }

    return dates.map((date) => {
      const daySubs = monthSubs.filter((s) => s.date === date);
      const daySales = monthSales.filter((s) => s.date === date);
      return {
        date: date.slice(5), // MM-DD
        calls: daySubs.reduce((sum, s) => sum + (Number(s.callsMade) || 0), 0),
        testDrives: daySubs.reduce((sum, s) => sum + (Number(s.testDrives) || 0), 0),
        sales: daySales.length,
      };
    });
  }, [monthSubs, monthSales]);

  // Compute trend direction (last 7 days vs previous 7 days for calls)
  const callTrend = useMemo(() => {
    const recent7 = chartData.slice(7).reduce((sum, d) => sum + d.calls, 0);
    const prev7 = chartData.slice(0, 7).reduce((sum, d) => sum + d.calls, 0);
    if (prev7 === 0) return recent7 > 0 ? "up" : "flat";
    return recent7 > prev7 ? "up" : recent7 < prev7 ? "down" : "flat";
  }, [chartData]);

  const trendLabel = callTrend === "up" ? "📈 Trending up" : callTrend === "down" ? "📉 Trending down" : "➡️ Steady";
  const trendColor = callTrend === "up" ? "text-green-600" : callTrend === "down" ? "text-red-500" : "text-slate-400";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            Team Activity Trends
          </span>
          <span className={`text-xs font-bold ${trendColor}`}>{trendLabel}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="calls"
              name="Calls"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="testDrives"
              name="Test Drives"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="sales"
              name="Sales"
              stroke="#10b981"
              strokeWidth={3}
              dot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
        <p className="text-xs text-slate-400 mt-2 text-center">Last 14 days · team-wide totals</p>
      </CardContent>
    </Card>
  );
}