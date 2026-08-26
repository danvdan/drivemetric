import { Phone, CalendarCheck, Car, Target } from "lucide-react";

function TargetBar({ label, value, goal, icon, accent }) {
  const safeGoal = goal && goal > 0 ? goal : 0;
  const pct = safeGoal > 0 ? Math.min(100, Math.round((value / safeGoal) * 100)) : 0;
  const met = safeGoal > 0 && value >= safeGoal;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">{label}</span>
          <span className="text-sm font-black text-slate-800 tabular-nums">
            {value}
            <span className="text-slate-400 font-medium"> / {safeGoal || "—"}</span>
          </span>
        </div>
        <div className="mt-1.5 h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${met ? "bg-emerald-500" : "bg-slate-800"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function DailyTargetStrip({ todayCalls, todayAppts, todayDrives, monthSales, teamMember }) {
  const callGoal = teamMember?.daily_call_goal || 0;
  const apptGoal = teamMember?.daily_appointment_goal || 0;
  const driveGoal = teamMember?.daily_test_drive_goal || 0;
  const monthlyGoal = teamMember?.monthly_sales_goal || 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <TargetBar label="Calls" value={todayCalls} goal={callGoal} icon={<Phone className="w-4 h-4 text-white" />} accent="bg-blue-500" />
      <TargetBar label="Appointments" value={todayAppts} goal={apptGoal} icon={<CalendarCheck className="w-4 h-4 text-white" />} accent="bg-violet-500" />
      <TargetBar label="Test Drives" value={todayDrives} goal={driveGoal} icon={<Car className="w-4 h-4 text-white" />} accent="bg-amber-500" />
      <TargetBar label="Monthly Units" value={monthSales} goal={monthlyGoal} icon={<Target className="w-4 h-4 text-white" />} accent="bg-emerald-600" />
    </div>
  );
}