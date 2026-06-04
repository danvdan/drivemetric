import { Card, CardContent } from "@/components/ui/card";
import { calcTotalCommission, calcPaceProjection } from "@/lib/commissionCalc";

const fmt = (n) => `$${n.toLocaleString()}`;

export default function RepCommissionCard({ rep, sales, payPlan, daysElapsed, totalDays, rank }) {
  const unitsSold = sales.length;
  const serviceDriveSales = sales.filter((s) => s.isServiceDrive).length;
  const buyIns = sales.filter((s) => s.isBuyIn).length;
  const boardBonus = payPlan?.boardBonus || 0;

  const breakdown = calcTotalCommission({ unitsSold, serviceDriveSales, buyIns, boardBonus });
  const projected = calcTotalCommission({
    unitsSold: calcPaceProjection(unitsSold, daysElapsed, totalDays),
    serviceDriveSales,
    buyIns,
    boardBonus,
  });

  const goal = payPlan?.monthlyGoal || 0;
  const goalPct = goal > 0 ? Math.min(100, Math.round((unitsSold / goal) * 100)) : null;

  const isLeader = rank === 1;

  return (
    <Card className={isLeader ? "border-amber-300 bg-amber-50" : ""}>
      <CardContent className="p-5 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isLeader && <span className="text-lg">🏆</span>}
            <span className="font-black text-base">{rep}</span>
            <span className="text-xs text-slate-500 font-medium">{unitsSold} units</span>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-green-700">{fmt(breakdown.total)}</div>
            <div className="text-xs text-slate-400">MTD earnings</div>
          </div>
        </div>

        {/* Goal progress */}
        {goalPct !== null && (
          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Goal: {unitsSold} / {goal} units</span>
              <span>{goalPct}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${goalPct >= 100 ? "bg-green-500" : goalPct >= 60 ? "bg-amber-400" : "bg-red-400"}`}
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Breakdown */}
        <div className="grid grid-cols-2 gap-1 text-xs text-slate-600">
          <span>Salary</span><span className="text-right font-semibold">{fmt(breakdown.salary)}</span>
          {breakdown.unitBonus > 0 && <><span>Unit bonus</span><span className="text-right font-semibold text-green-700">+{fmt(breakdown.unitBonus)}</span></>}
          {breakdown.serviceDriveBonus > 0 && <><span>Service drive ({serviceDriveSales}×)</span><span className="text-right font-semibold text-green-700">+{fmt(breakdown.serviceDriveBonus)}</span></>}
          {breakdown.buyInBonus > 0 && <><span>Buy-ins ({buyIns}×)</span><span className="text-right font-semibold text-green-700">+{fmt(breakdown.buyInBonus)}</span></>}
          {breakdown.boardBonus > 0 && <><span>Board bonus</span><span className="text-right font-semibold text-green-700">+{fmt(breakdown.boardBonus)}</span></>}
        </div>

        {/* Projection */}
        {daysElapsed > 0 && (
          <div className="bg-slate-50 rounded-lg px-3 py-2 text-xs text-slate-500 flex justify-between">
            <span>📈 Month-end forecast</span>
            <span className="font-bold text-slate-700">{fmt(projected.total)}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}