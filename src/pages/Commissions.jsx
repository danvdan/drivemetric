import { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Settings } from "lucide-react";
import RepCommissionCard from "@/components/commissions/RepCommissionCard";
import LogSaleModal from "@/components/commissions/LogSaleModal";
import PayPlanSettings from "@/components/commissions/PayPlanSettings";
import { calcTotalCommission } from "@/lib/commissionCalc";
import PaceAlerts from "@/components/commissions/PaceAlerts";

const SALESPEOPLE = ["CJ", "Ryan", "Kamal", "Mike", "Ghanim", "Emily", "Arkadii", "Keara", "Braiden"];

function getMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysElapsed = now.getDate();
  return { start, end, totalDays, daysElapsed };
}

export default function Commissions() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const repName = isAdmin ? null : (user?.salesperson_name || "");
  const [showLogSale, setShowLogSale] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const { start, end, totalDays, daysElapsed } = getMonthRange();

  const { data: sales = [], refetch: refetchSales } = useQuery({
    queryKey: ["carSales", start, end],
    queryFn: async () => {
      const all = await base44.entities.CarSale.list("-date", 500);
      return all.filter((s) => s.date >= start && s.date <= end);
    },
  });

  const { data: payPlans = [], refetch: refetchPlans } = useQuery({
    queryKey: ["payPlans"],
    queryFn: () => base44.entities.SalespersonPayPlan.list(),
  });

  const repData = useMemo(() => {
    // Non-admins must have a valid repName to see anything
    if (!isAdmin && !repName) return [];
    const list = isAdmin ? SALESPEOPLE : SALESPEOPLE.filter(r => r === repName);
    return list.map((rep) => {
      const repSales = sales.filter((s) => s.salesperson === rep);
      const payPlan = payPlans.find((p) => p.salesperson === rep);
      const unitsSold = repSales.length;
      const breakdown = calcTotalCommission({
        unitsSold,
        serviceDriveSales: repSales.filter((s) => s.isServiceDrive).length,
        buyIns: repSales.filter((s) => s.isBuyIn).length,
        boardBonus: payPlan?.boardBonus || 0,
      });
      return { rep, repSales, payPlan, total: breakdown.total };
    }).sort((a, b) => b.total - a.total);
  }, [sales, payPlans, isAdmin, repName]);

  const totalPayroll = repData.reduce((sum, r) => sum + r.total, 0);

  const handleDeleteSale = async (id) => {
    await base44.entities.CarSale.delete(id);
    refetchSales();
    queryClient.invalidateQueries({ queryKey: ["carSales"] });
  };

  const monthLabel = new Date().toLocaleString("default", { month: "long", year: "numeric" });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black">💰 Commission Tracker</h1>
            <p className="text-slate-300 text-sm">{monthLabel} · Day {daysElapsed} of {totalDays}</p>
          </div>
          {isAdmin && (
            <div className="text-right">
              <div className="text-3xl font-black">${totalPayroll.toLocaleString()}</div>
              <div className="text-slate-400 text-xs">Total MTD payroll</div>
            </div>
          )}
        </div>
      </div>

      {/* Actions — admin only */}
      {isAdmin && (
        <div className="flex gap-2 flex-wrap">
          <Button className="bg-black text-white gap-2" onClick={() => setShowLogSale(true)}>
            <Plus className="w-4 h-4" /> Log a Sale
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => setShowSettings(!showSettings)}>
            <Settings className="w-4 h-4" /> Pay Plan Settings
          </Button>
        </div>
      )}

      {/* Settings panel */}
      {showSettings && isAdmin && (
        <PayPlanSettings
          payPlans={payPlans}
          onRefresh={() => {
            refetchPlans();
            queryClient.invalidateQueries({ queryKey: ["payPlans"] });
          }}
        />
      )}

      {/* Pace alerts — admin only */}
      {isAdmin && <PaceAlerts repData={repData} daysElapsed={daysElapsed} totalDays={totalDays} />}

      {/* Rep cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {repData.map(({ rep, repSales, payPlan, total }, i) => (
          <RepCommissionCard
            key={rep}
            rep={rep}
            sales={repSales}
            payPlan={payPlan}
            daysElapsed={daysElapsed}
            totalDays={totalDays}
            rank={i + 1}
            isAdmin={isAdmin}
            onDeleteSale={handleDeleteSale}
          />
        ))}
      </div>

      {/* Log sale modal */}
      {showLogSale && (
        <LogSaleModal
          onClose={() => setShowLogSale(false)}
          onSaved={() => {
            refetchSales();
            queryClient.invalidateQueries({ queryKey: ["carSales"] });
          }}
        />
      )}
    </div>
  );
}