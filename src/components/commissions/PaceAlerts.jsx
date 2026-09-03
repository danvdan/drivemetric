import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Shows alerts for reps who are significantly behind their monthly unit goal pace.
 * "Behind pace" = their current units are less than 60% of where they should be
 * based on their WORKING days elapsed in the month (scheduled days off excluded).
 */
export default function PaceAlerts({ repData, daysElapsed, totalDays, repWorkingDays = {} }) {
  if (daysElapsed < 5) return null; // Too early in the month to be meaningful

  // Per-rep working days; falls back to calendar days when unknown
  const wdFor = (rep) => repWorkingDays[rep] || { elapsed: daysElapsed, total: totalDays };

  const alerts = repData.filter(({ rep, repSales, payPlan }) => {
    const goal = payPlan?.monthlyGoal;
    if (!goal || goal <= 0) return false;

    const unitsSold = repSales.length;
    const { elapsed, total } = wdFor(rep);
    const expectedByNow = (goal / total) * elapsed;
    const pctOfExpected = unitsSold / expectedByNow;

    // Flag if they're below 60% of where they should be
    return pctOfExpected < 0.6;
  }).map(({ rep, repSales, payPlan }) => {
    const unitsSold = repSales.length;
    const goal = payPlan.monthlyGoal;
    const { elapsed, total } = wdFor(rep);
    const expectedByNow = Math.round((goal / total) * elapsed);
    const unitsShort = expectedByNow - unitsSold;
    return { rep, unitsSold, goal, expectedByNow, unitsShort };
  });

  if (alerts.length === 0) return null;

  return (
    <Card className="border-red-200 bg-red-50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-red-700 text-base">
          <AlertTriangle className="w-5 h-5" />
          Behind Pace ({alerts.length} rep{alerts.length !== 1 ? "s" : ""})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {alerts.map(({ rep, unitsSold, goal, expectedByNow, unitsShort }) => (
          <div key={rep} className="flex items-center justify-between bg-white border border-red-100 rounded-lg px-4 py-2.5">
            <div>
              <span className="font-black text-sm">{rep}</span>
              <span className="text-xs text-slate-500 ml-2">
                {unitsSold} sold · expected ~{expectedByNow} by now · goal {goal}
              </span>
            </div>
            <span className="text-xs font-bold text-red-600 bg-red-100 px-2 py-1 rounded-full whitespace-nowrap">
              -{unitsShort} unit{unitsShort !== 1 ? "s" : ""} behind
            </span>
          </div>
        ))}
        <p className="text-xs text-red-400 pt-1">
          Based on linear pace needed to hit the monthly goal — scheduled days off are excluded.
        </p>
      </CardContent>
    </Card>
  );
}