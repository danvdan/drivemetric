import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { calcTotalCommission, calcPaceProjection } from "@/lib/commissionCalc";

const fmt = (n) => `$${n.toLocaleString()}`;

export default function RepCommissionCard({ rep, sales, payPlan, daysElapsed, totalDays, rank, isAdmin, onDeleteSale, config }) {
  const [showSales, setShowSales] = useState(false);

  const unitsSold = sales.length;
  const newUnits = sales.filter((s) => s.saleType === "New").length;
  const usedUnits = sales.filter((s) => s.saleType === "Used").length;
  const serviceDriveSales = sales.filter((s) => s.isServiceDrive).length;
  const buyIns = sales.filter((s) => s.isBuyIn).length;
  const boardBonus = payPlan?.boardBonus || 0;

  const breakdown = calcTotalCommission({ newUnits, usedUnits, serviceDriveSales, buyIns, boardBonus, config });

  // Forecast: project units at current pace, then calculate full commission for that projected count
  // But keep per-deal bonuses (service drive, buy-ins) and board bonus as-is (not projected)
  const projectedNew = daysElapsed > 0 ? calcPaceProjection(newUnits, daysElapsed, totalDays) : newUnits;
  const projectedUsed = daysElapsed > 0 ? calcPaceProjection(usedUnits, daysElapsed, totalDays) : usedUnits;
  const projectedUnits = projectedNew + projectedUsed;
  const projectedServiceDrive = daysElapsed > 0 ? calcPaceProjection(serviceDriveSales, daysElapsed, totalDays) : serviceDriveSales;
  const projectedBuyIns = daysElapsed > 0 ? calcPaceProjection(buyIns, daysElapsed, totalDays) : buyIns;
  const projected = calcTotalCommission({
    newUnits: projectedNew,
    usedUnits: projectedUsed,
    serviceDriveSales: projectedServiceDrive,
    buyIns: projectedBuyIns,
    boardBonus,
    config,
  });

  const goal = payPlan?.monthlyGoal || 0;
  const goalPct = goal > 0 ? Math.min(100, Math.round((unitsSold / goal) * 100)) : null;
  const isLeader = rank === 1 && unitsSold > 0;

  return (
    <Card className={isLeader ? "border-amber-300 bg-amber-50" : ""}>
      <CardContent className="p-5 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isLeader && <span className="text-lg">🏆</span>}
            <span className="font-black text-base">{rep}</span>
            <span className="text-xs text-slate-500 font-medium">{unitsSold} unit{unitsSold !== 1 ? "s" : ""}</span>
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

        {/* Pay breakdown */}
        <div className="grid grid-cols-2 gap-1 text-xs text-slate-600">
          <span>Salary</span><span className="text-right font-semibold">{fmt(breakdown.salary)}</span>
          {breakdown.newUnitBonus > 0 && <><span>New units ({newUnits} × ${breakdown.newRate}/unit)</span><span className="text-right font-semibold text-green-700">+{fmt(breakdown.newUnitBonus)}</span></>}
          {breakdown.usedUnitBonus > 0 && <><span>Used units ({usedUnits} × ${breakdown.usedRate}/unit)</span><span className="text-right font-semibold text-green-700">+{fmt(breakdown.usedUnitBonus)}</span></>}
          {breakdown.serviceDriveBonus > 0 && <><span>Service drive ({serviceDriveSales}×)</span><span className="text-right font-semibold text-green-700">+{fmt(breakdown.serviceDriveBonus)}</span></>}
          {breakdown.buyInBonus > 0 && <><span>Buy-ins ({buyIns}×)</span><span className="text-right font-semibold text-green-700">+{fmt(breakdown.buyInBonus)}</span></>}
          {breakdown.boardBonus > 0 && <><span>Board bonus</span><span className="text-right font-semibold text-green-700">+{fmt(breakdown.boardBonus)}</span></>}
        </div>

        {/* Projection */}
        {daysElapsed >= 7 && unitsSold > 0 && (
          <div className="bg-slate-50 rounded-lg px-3 py-2 text-xs text-slate-500 flex justify-between">
            <span>📈 Month-end forecast (~{projectedUnits} units)</span>
            <span className="font-bold text-slate-700">{fmt(projected.total)}</span>
          </div>
        )}

        {/* Sales list toggle */}
        {unitsSold > 0 && (
          <button
            className="w-full flex items-center justify-between text-xs text-slate-500 hover:text-slate-700 transition-colors pt-1 border-t border-slate-100"
            onClick={() => setShowSales((v) => !v)}
          >
            <span>{showSales ? "Hide" : "Show"} {unitsSold} sale{unitsSold !== 1 ? "s" : ""}</span>
            {showSales ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        )}

        {/* Individual sales */}
        {showSales && (
          <div className="space-y-1.5">
            {[...sales].sort((a, b) => b.date?.localeCompare(a.date)).map((sale) => (
              <div key={sale.id} className="flex items-center justify-between bg-white border border-slate-100 rounded-lg px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{sale.saleType}</span>
                  <span className="text-slate-400">{sale.date}</span>
                  {sale.isServiceDrive && <span className="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-semibold">Svc</span>}
                  {sale.isBuyIn && <span className="bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-semibold">Buy-In</span>}
                  {sale.notes && <span className="text-slate-400 italic truncate max-w-[80px]">{sale.notes}</span>}
                </div>
                {isAdmin && (
                  <button
                    className="text-slate-300 hover:text-red-500 transition-colors ml-2 flex-shrink-0"
                    onClick={() => onDeleteSale(sale.id)}
                    title="Delete sale"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}