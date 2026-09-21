import { useState, useMemo, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Settings, Sliders, DollarSign } from "lucide-react";
import RepCommissionCard from "@/components/commissions/RepCommissionCard";
import LogSaleModal from "@/components/commissions/LogSaleModal";
import PayPlanSettings from "@/components/commissions/PayPlanSettings";
import { calcTotalCommission } from "@/lib/commissionCalc";
import PaceAlerts from "@/components/commissions/PaceAlerts";
import GoalCelebration from "@/components/GoalCelebration";
import { AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";

import { localDateString } from "@/lib/localDate";
import { expectedWorkingDays } from "@/lib/workDays";

function getMonthRange() {
  const now = new Date();
  const start = localDateString(new Date(now.getFullYear(), now.getMonth(), 1));
  const end = localDateString(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysElapsed = now.getDate();
  return { start, end, totalDays, daysElapsed };
}

export default function Commissions() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const repName = isAdmin ? null : (user?.salesperson_name || "");
  const { members: allMembers } = useTeamMembers();
  const SALESPEOPLE = useMemo(
    () => allMembers.filter((m) => m.role === "Sales Rep" || !m.role).map((m) => m.full_name),
    [allMembers]
  );
  const [showLogSale, setShowLogSale] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [celebratingRep, setCelebratingRep] = useState(null);
  const prevGoalHitters = useRef(new Set());
  const { start, end, totalDays, daysElapsed } = getMonthRange();

  const { data: sales = [], refetch: refetchSales } = useQuery({
    queryKey: ["carSales", start, end, isAdmin, user?.dealership_id],
    queryFn: async () => {
      const all = await base44.entities.CarSale.list("-date", 500);
      // Non-admins: RLS already scopes to their own sales — no dealership filter needed.
      // Admins: filter to their dealership (including legacy sales with no dealership_id).
      return all.filter((s) => s.date >= start && s.date <= end && !s.voided &&
        (isAdmin ? s.dealership_id === user?.dealership_id : true));
    },
  });

  const { data: payPlans = [], refetch: refetchPlans } = useQuery({
    queryKey: ["payPlans"],
    queryFn: () => base44.entities.SalespersonPayPlan.list(),
  });

  const { data: payPlanConfig = null, refetch: refetchConfig } = useQuery({
    queryKey: ["payPlanConfig", user?.dealership_id],
    queryFn: async () => {
      const rows = await base44.entities.PayPlanConfig.filter({ dealership_id: user?.dealership_id });
      return rows[0] || null;
    },
    enabled: !!user?.dealership_id,
  });

  // Logged days off (RLS scopes non-admins to their own records)
  const { data: daysOff = [] } = useQuery({
    queryKey: ["daysOff", "commissions", start, end, isAdmin],
    queryFn: async () => {
      const all = await base44.entities.DayOff.list("-date", 500);
      return isAdmin ? all.filter(d => d.dealership_id === user?.dealership_id) : all;
    },
  });

  const repData = useMemo(() => {
    // Non-admins must have a valid repName to see anything
    if (!isAdmin && !repName) return [];
    const list = isAdmin ? SALESPEOPLE : (repName ? [repName] : []);
    return list.map((rep) => {
      const member = isAdmin
        ? allMembers.find((m) => m.full_name === rep)
        : allMembers.find((m) => m.user_id === user?.id) || allMembers.find((m) => m.full_name === rep);
      const repSales = sales.filter((s) => {
        if (!isAdmin) return s.user_id === user?.id;
        if (member?.user_id) return s.user_id === member.user_id;
        return (s.salesperson || "").toLowerCase().trim() === rep.toLowerCase().trim();
      });
      const payPlan = payPlans.find((p) => (p.salesperson || "").toLowerCase() === rep.toLowerCase());
      const breakdown = calcTotalCommission({
        newUnits: repSales.filter((s) => s.saleType === "New").length,
        usedUnits: repSales.filter((s) => s.saleType === "Used").length,
        serviceDriveSales: repSales.filter((s) => s.isServiceDrive).length,
        buyIns: repSales.filter((s) => s.isBuyIn).length,
        boardBonus: payPlan?.boardBonus || 0,
        config: payPlanConfig || undefined,
      });
      return { rep, repSales, payPlan, total: breakdown.total };
    }).sort((a, b) => b.total - a.total);
  }, [sales, payPlans, payPlanConfig, isAdmin, repName, SALESPEOPLE, allMembers, user?.id]);

  // Per-rep working days (calendar days minus their logged days off + profile defaults)
  // — used for MTD pacing and month-end forecasts instead of raw calendar days
  const repWorkingDays = useMemo(() => {
    const map = {};
    for (const { rep } of repData) {
      const member = allMembers.find(m => (m.full_name || "").toLowerCase() === rep.toLowerCase()) || null;
      map[rep] = {
        elapsed: Math.max(1, expectedWorkingDays(member, daysOff, start, localDateString())),
        total: Math.max(1, expectedWorkingDays(member, daysOff, start, end)),
      };
    }
    return map;
  }, [repData, allMembers, daysOff, start, end]);

  const totalPayroll = repData.reduce((sum, r) => sum + r.total, 0);

  // Detect reps newly hitting their goal and trigger celebration
  useEffect(() => {
    if (!isAdmin) return;
    repData.forEach(({ rep, repSales, payPlan }) => {
      const goal = payPlan?.monthlyGoal || 0;
      if (goal > 0 && repSales.length >= goal && !prevGoalHitters.current.has(rep)) {
        setCelebratingRep(rep);
      }
      if (goal > 0 && repSales.length >= goal) prevGoalHitters.current.add(rep);
    });
  }, [repData]);

  const handleDeleteSale = async (id) => {
    await base44.entities.CarSale.delete(id);
    refetchSales();
    queryClient.invalidateQueries({ queryKey: ["carSales"] });
  };

  const monthLabel = new Date().toLocaleString("default", { month: "long", year: "numeric" });

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div
        className="relative text-white rounded-2xl p-6 shadow-xl overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0f0f1a 0%, #1a0533 40%, #0c1a2e 100%)",
          boxShadow: "0 0 60px rgba(6,182,212,0.15), 0 8px 32px rgba(0,0,0,0.4)",
        }}
      >
        {/* Glow accents */}
        <div className="absolute top-0 left-0 w-64 h-64 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 70%)", transform: "translate(-40%, -40%)" }} />
        <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(6,182,212,0.14) 0%, transparent 70%)", transform: "translate(30%, 40%)" }} />

        <div className="relative flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight" style={{ textShadow: "0 0 30px rgba(6,182,212,0.5)" }}>
              💰 Commission Tracker
            </h1>
            <p className="text-slate-400 text-sm mt-0.5">{monthLabel} · Day {daysElapsed} of {totalDays}</p>
          </div>
          {isAdmin && (
            <div className="text-right">
              <div
                className="text-3xl font-black"
                style={{
                  background: "linear-gradient(90deg, #00ffff, #a855f7)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  filter: "drop-shadow(0 0 12px rgba(6,182,212,0.6))",
                }}
              >
                ${totalPayroll.toLocaleString()}
              </div>
              <div className="text-slate-500 text-xs">Total MTD payroll</div>
            </div>
          )}
        </div>
      </div>

      {/* Actions — admin only */}
      {isAdmin && (
        <div className="flex gap-2 flex-wrap">
          <Button className="bg-black text-white gap-2 select-none min-h-[44px]" onClick={() => setShowLogSale(true)}>
            <Plus className="w-4 h-4" /> Log a Sale
          </Button>
          <Button variant="outline" className="gap-2 select-none min-h-[44px]" onClick={() => setShowSettings(!showSettings)}>
            <Settings className="w-4 h-4" /> Pay Plan Settings
          </Button>
          <Link to="/pay-plan">
            <Button variant="outline" className="gap-2 select-none min-h-[44px] w-full">
              <Sliders className="w-4 h-4" /> Pay Plan Admin
            </Button>
          </Link>
        </div>
      )}

      {/* Settings panel */}
      {showSettings && isAdmin && (
        <PayPlanSettings
          payPlans={payPlans}
          teamMembers={allMembers}
          dealershipId={user?.dealership_id}
          payPlanConfig={payPlanConfig}
          onRefresh={() => {
            refetchPlans();
            refetchConfig();
            queryClient.invalidateQueries({ queryKey: ["payPlans"] });
            queryClient.invalidateQueries({ queryKey: ["payPlanConfig"] });
          }}
        />
      )}

      {/* Pace alerts — admin only */}
      {isAdmin && <PaceAlerts repData={repData} daysElapsed={daysElapsed} totalDays={totalDays} repWorkingDays={repWorkingDays} />}

      {/* Rep cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {repData.map(({ rep, repSales, payPlan, total }, i) => {
          const wd = repWorkingDays[rep] || { elapsed: daysElapsed, total: totalDays };
          return (
            <RepCommissionCard
              key={rep}
              rep={rep}
              sales={repSales}
              payPlan={payPlan}
              daysElapsed={wd.elapsed}
              totalDays={wd.total}
              rank={i + 1}
              isAdmin={isAdmin}
              onDeleteSale={handleDeleteSale}
              config={payPlanConfig || undefined}
            />
          );
        })}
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

      {/* Empty state for salespeople without a linked profile */}
      {!isAdmin && !repName && (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <DollarSign className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-lg font-black text-slate-700 dark:text-slate-200">Profile not linked yet</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your salesperson name isn't set up. Visit your profile to link it and start tracking commissions.
            </p>
            <Link to="/profile">
              <Button variant="outline" className="mt-2">Go to Profile</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Goal celebration overlay */}
      <AnimatePresence>
        {celebratingRep && (
          <GoalCelebration rep={celebratingRep} onClose={() => setCelebratingRep(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}