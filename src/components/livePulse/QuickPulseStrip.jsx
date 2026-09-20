import { useMemo, useState } from "react";
import { Pencil, Clock, Check } from "lucide-react";
import { useMyPulse } from "@/hooks/usePulse";
import { localDateString } from "@/lib/localDate";
import { pulseUpdatedLabel } from "@/lib/livePulse";
import UpdatePulseDrawer from "@/components/livePulse/UpdatePulseDrawer";

function PulseMetric({ label, value, goal, field, onChange, busy }) {
  const met = goal > 0 && value >= goal;
  return (
    <div className={`rounded-xl border px-2.5 py-2 ${met ? "border-emerald-400/35 bg-emerald-400/10" : "border-white/10 bg-white/5"}`}>
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span className="text-[10px] font-black uppercase tracking-wide text-slate-400">{label}</span>
        <span className={`text-sm font-black tabular-nums ${met ? "text-emerald-300" : "text-white"}`}>
          {value}<span className="text-slate-500 font-semibold">/{goal || "—"}</span>
        </span>
      </div>
      <div className="grid grid-cols-[30px_1fr_30px] gap-1 items-center">
        <button
          type="button"
          disabled={busy || value <= 0}
          onClick={() => onChange(field, -1)}
          className="h-8 rounded-lg bg-white/10 text-white text-lg font-black disabled:opacity-25 active:scale-95"
          aria-label={`Decrease ${label}`}
        >−</button>
        <div className="text-center text-[10px] font-bold text-slate-400">{met ? "GOAL ✓" : "LIVE"}</div>
        <button
          type="button"
          disabled={busy}
          onClick={() => onChange(field, 1)}
          className="h-8 rounded-lg bg-yellow-400 text-black text-lg font-black disabled:opacity-50 active:scale-95"
          aria-label={`Increase ${label}`}
        >+</button>
      </div>
    </div>
  );
}

export default function QuickPulseStrip({ goals, monthSales = 0, monthlyGoal = 0 }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pulse, quickIncrement, incrementing, confirmPulse, confirming } = useMyPulse(localDateString());

  const status = useMemo(
    () => pulseUpdatedLabel(pulse),
    [pulse?.updated_date, pulse?.metrics_updated_at, pulse?.confirmed_at, pulse?.source]
  );

  const values = {
    calls: Number(pulse?.calls) || 0,
    appointments: Number(pulse?.appointments) || 0,
    test_drives: Number(pulse?.test_drives) || 0,
  };

  const adjust = async (field, by) => {
    await quickIncrement({ field, by });
  };

  const confirm = async () => {
    await confirmPulse();
  };

  return (
    <div className="mt-3 border-t border-white/10 pt-3">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <div className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">Live Pulse</div>
          <div className={`flex items-center gap-1 text-[10px] mt-0.5 ${status.stale ? "text-amber-300" : "text-slate-400"}`}>
            <Clock className="w-3 h-3" />
            <span className="truncate">{status.text}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-black text-emerald-300 bg-emerald-400/10 border border-emerald-400/20 rounded-full px-2 py-1">
            {monthSales}/{monthlyGoal || "—"} UNITS MTD
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="w-8 h-8 rounded-lg bg-white/10 border border-white/10 flex items-center justify-center text-white"
            aria-label="Update all Pulse numbers"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {(status.stale || !pulse) && (
        <div className="mb-2.5 rounded-lg border border-amber-400/20 bg-amber-400/10 px-2.5 py-2 flex items-center justify-between gap-2">
          <div className="text-[11px] text-amber-100 leading-tight">
            {pulse ? `Still at ${values.calls} calls · ${values.appointments} appts · ${values.test_drives} drives?` : "Give Coach a quick starting point."}
          </div>
          <div className="flex gap-1.5 shrink-0">
            {pulse && (
              <button
                type="button"
                onClick={confirm}
                disabled={confirming}
                className="h-8 px-2.5 rounded-lg bg-white text-black text-[10px] font-black disabled:opacity-50 flex items-center gap-1"
              >
                <Check className="w-3 h-3" /> {confirming ? "..." : "NO CHANGE"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="h-8 px-2.5 rounded-lg bg-yellow-400 text-black text-[10px] font-black"
            >UPDATE</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        <PulseMetric label="Calls" value={values.calls} goal={goals.callGoal || 0} field="calls" onChange={adjust} busy={incrementing} />
        <PulseMetric label="Appts" value={values.appointments} goal={goals.apptGoal || 0} field="appointments" onChange={adjust} busy={incrementing} />
        <PulseMetric label="Drives" value={values.test_drives} goal={goals.driveGoal || 0} field="test_drives" onChange={adjust} busy={incrementing} />
      </div>

      <UpdatePulseDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </div>
  );
}
