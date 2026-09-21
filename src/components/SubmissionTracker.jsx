import { useMemo } from "react";
import { CheckCircle2, XCircle, Circle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { localDateString, parseLocalDate } from "@/lib/localDate";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getWeekDates(startStr) {
  const start = parseLocalDate(startStr);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return localDateString(d);
  });
}

function fmtDay(dateStr) {
  return new Date(dateStr + "T00:00:00").getDate();
}

export default function SubmissionTracker({ salespeople, members = [], weekSubs, weekRange }) {
  const weekDates = useMemo(() => getWeekDates(weekRange.start), [weekRange.start]);
  const todayStr = localDateString();

  const memberByName = useMemo(() => Object.fromEntries(members.map((m) => [m.full_name, m])), [members]);

  // Map: { "identity|date" → submission }. user_id wins; exact full name is legacy fallback.
  const subMap = useMemo(() => {
    const map = {};
    weekSubs.forEach((s) => {
      const identity = s.user_id ? `u:${s.user_id}` : `n:${(s.salesperson || "").trim().toLowerCase()}`;
      map[`${identity}|${s.date}`] = s;
    });
    return map;
  }, [weekSubs]);

  const findSub = (name, date) => {
    const member = memberByName[name];
    const identity = member?.user_id ? `u:${member.user_id}` : `n:${name.trim().toLowerCase()}`;
    return subMap[`${identity}|${date}`] || null;
  };

  const compliance = useMemo(() => {
    const daysElapsed = weekDates.filter((d) => d <= todayStr).length;
    let totalExpected = 0;
    let totalSubmitted = 0;
    salespeople.forEach((name) => {
      for (const date of weekDates) {
        if (date > todayStr) continue;
        totalExpected++;
        if (findSub(name, date)) totalSubmitted++;
      }
    });
    return { totalExpected, totalSubmitted, rate: totalExpected > 0 ? Math.round((totalSubmitted / totalExpected) * 100) : 0 };
  }, [weekDates, weekSubs, salespeople, todayStr]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">📋 Submission Tracker</CardTitle>
            <p className="text-xs text-slate-400 mt-0.5">{weekRange.start} → {weekRange.end}</p>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-black ${compliance.rate >= 80 ? "text-green-600" : compliance.rate >= 50 ? "text-amber-500" : "text-red-500"}`}>
              {compliance.rate}%
            </div>
            <div className="text-xs text-slate-400">{compliance.totalSubmitted}/{compliance.totalExpected} submitted</div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2 text-xs font-semibold text-slate-500 uppercase sticky left-0 bg-card">Rep</th>
                {weekDates.map((date, i) => {
                  const isToday = date === todayStr;
                  const isPast = date < todayStr;
                  return (
                    <th key={date} className={`p-2 text-center min-w-[42px] ${isToday ? "bg-blue-50" : ""}`}>
                      <div className="text-xs font-bold text-slate-500">{DOW[i]}</div>
                      <div className={`text-sm font-black ${isPast ? "text-slate-400" : isToday ? "text-blue-600" : "text-slate-300"}`}>{fmtDay(date)}</div>
                    </th>
                  );
                })}
                <th className="p-2 text-center text-xs font-semibold text-slate-500 uppercase">Total</th>
              </tr>
            </thead>
            <tbody>
              {salespeople.map((name) => {
                let submittedCount = 0;
                const elapsed = weekDates.filter((d) => d <= todayStr).length;
                return (
                  <tr key={name} className="border-b hover:bg-slate-50">
                    <td className="p-2 font-bold text-sm whitespace-nowrap sticky left-0 bg-card">{name}</td>
                    {weekDates.map((date) => {
                      const isFuture = date > todayStr;
                      const sub = findSub(name, date);
                      if (sub) submittedCount++;
                      return (
                        <td key={date} className={`p-2 text-center ${date === todayStr ? "bg-blue-50/50" : ""}`}>
                          {isFuture ? (
                            <Circle className="w-4 h-4 text-slate-200 mx-auto" />
                          ) : sub ? (
                            <CheckCircle2 className={`w-5 h-5 mx-auto ${
                              sub.status === "Green" ? "text-green-600"
                              : sub.status === "Yellow" ? "text-amber-500"
                              : "text-red-400"
                            }`} />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-300 mx-auto" />
                          )}
                        </td>
                      );
                    })}
                    <td className="p-2 text-center">
                      <span className={`text-sm font-black ${submittedCount === elapsed ? "text-green-600" : submittedCount >= elapsed * 0.6 ? "text-amber-500" : "text-red-500"}`}>
                        {submittedCount}/{elapsed}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-4 mt-3 text-xs text-slate-400 flex-wrap">
          <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-green-600" /> Submitted</span>
          <span className="flex items-center gap-1"><XCircle className="w-4 h-4 text-red-300" /> Missing</span>
          <span className="flex items-center gap-1"><Circle className="w-4 h-4 text-slate-200" /> Upcoming</span>
        </div>
      </CardContent>
    </Card>
  );
}