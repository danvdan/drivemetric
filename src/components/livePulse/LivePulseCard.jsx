import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Phone, CalendarCheck, Car, Users, Pencil, Plus, TrendingUp, Clock } from "lucide-react";
import { useMyPulse } from "@/hooks/usePulse";
import { useAuth } from "@/lib/AuthContext";
import { useNavigate } from "react-router-dom";
import { pulseUpdatedLabel } from "@/lib/livePulse";
import UpdatePulseDrawer from "@/components/livePulse/UpdatePulseDrawer";
import { localDateString } from "@/lib/localDate";
import { useState } from "react";

function MetricBar({ label, value, goal, icon, color, sub }) {
  const safeGoal = goal && goal > 0 ? goal : 0;
  const pct = safeGoal > 0 ? Math.min(100, Math.round((value / safeGoal) * 100)) : 0;
  const met = safeGoal > 0 && value >= safeGoal;
  const blocks = Math.round((pct / 10));
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] font-black text-slate-400 uppercase tracking-wide flex items-center gap-1">
          {icon} {label}
        </span>
        <span className="text-sm font-black text-white tabular-nums">
          {value}
          <span className="text-slate-500 font-medium"> / {safeGoal || "—"}</span>
          {sub && <span className="text-slate-500 font-medium text-[10px] ml-1">{sub}</span>}
        </span>
      </div>
      <div className="flex gap-0.5 h-2">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className={`flex-1 rounded-sm transition-all ${i < blocks ? color : "bg-white/10"}`}
          />
        ))}
      </div>
    </div>
  );
}

export default function LivePulseCard({ goals, monthSales, monthlyGoal }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pulse, quickIncrement, incrementing, confirmPulse, confirming } = useMyPulse(localDateString());
  const queryClient = useQueryClient();

  const calls = Number(pulse?.calls) || 0;
  const appts = Number(pulse?.appointments) || 0;
  const drives = Number(pulse?.test_drives) || 0;
  const fresh = Number(pulse?.fresh_customers) || 0;

  const updated = useMemo(() => pulseUpdatedLabel(pulse), [pulse?.updated_date, pulse?.metrics_updated_at, pulse?.confirmed_at, pulse?.source]);

  const [flash, setFlash] = useState(null);
  const inc = async (field, by = 1) => {
    await quickIncrement({ field, by });
    queryClient.invalidateQueries({ queryKey: ["dailyPulse"] });
    setFlash(field);
    setTimeout(() => setFlash((f) => (f === field ? null : f)), 700);
  };

  const confirmNoChange = async () => {
    await confirmPulse();
    queryClient.invalidateQueries({ queryKey: ["dailyPulse"] });
  };

  return (
    <section className="rounded-2xl bg-slate-900 text-white p-5 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-black" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight leading-none">LIVE PULSE</h2>
            <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {updated.text}
              {updated.stale && <span className="text-amber-400"> · stale</span>}
            </p>
          </div>
        </div>
        <button
          onClick={() => setDrawerOpen(true)}
          className="flex items-center gap-1.5 text-xs font-black bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-2 rounded-lg transition-colors"
        >
          <Pencil className="w-3.5 h-3.5" /> UPDATE MY NUMBERS
        </button>
      </div>

      {pulse && updated.stale && (
        <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3">
          <div className="text-xs font-black text-amber-300 uppercase tracking-wide">Quick Pulse Check</div>
          <p className="text-sm text-slate-200 mt-1">Still at {calls} calls · {appts} appt{appts === 1 ? "" : "s"} · {drives} drive{drives === 1 ? "" : "s"}?</p>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button
              onClick={confirmNoChange}
              disabled={confirming}
              className="rounded-lg bg-white text-black py-2 text-xs font-black disabled:opacity-50"
            >
              {confirming ? "CONFIRMING…" : "NO CHANGE"}
            </button>
            <button
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg border border-white/20 bg-white/10 py-2 text-xs font-black text-white"
            >
              UPDATE
            </button>
          </div>
        </div>
      )}

      {!pulse && (
        <div className="mb-4 rounded-xl border border-white/15 bg-white/5 p-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-black text-white">START TODAY'S PULSE</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Three numbers now means better coaching all day.</p>
          </div>
          <button onClick={() => setDrawerOpen(true)} className="shrink-0 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-black text-black">UPDATE</button>
        </div>
      )}

      <div className="space-y-3">
        <MetricBar label="Calls" value={calls} goal={goals.callGoal} icon={<Phone className="w-3 h-3" />} color="bg-blue-500" />
        <MetricBar label="Appointments" value={appts} goal={goals.apptGoal} icon={<CalendarCheck className="w-3 h-3" />} color="bg-violet-500" />
        <MetricBar label="Test Drives" value={drives} goal={goals.driveGoal} icon={<Car className="w-3 h-3" />} color="bg-amber-500" />
        <MetricBar label="Units" value={monthSales} goal={monthlyGoal} icon={<Users className="w-3 h-3" />} color="bg-emerald-500" sub="MTD" />
      </div>

      {/* Quick +1 controls — fast, no confirmation, subtle */}
      <div className="grid grid-cols-4 gap-2 mt-4">
        {[
          { label: "CALL", field: "calls", color: "bg-blue-500/15 text-blue-300 border-blue-500/30" },
          { label: "APPT", field: "appointments", color: "bg-violet-500/15 text-violet-300 border-violet-500/30" },
          { label: "DRIVE", field: "test_drives", color: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
          { label: "SALE", field: null, color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
        ].map((q) => (
          <button
            key={q.label}
            disabled={incrementing && q.field}
            onClick={() => (q.field ? inc(q.field) : navigate("/commissions"))}
            className={`flex items-center justify-center gap-0.5 py-2.5 rounded-xl border font-black text-xs transition-all active:scale-95 disabled:opacity-50 ${q.color} ${flash === q.field ? "ring-2 ring-emerald-400 scale-105" : ""}`}
          >
            <Plus className="w-3.5 h-3.5" /> {q.label}
          </button>
        ))}
      </div>

      <UpdatePulseDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </section>
  );
}