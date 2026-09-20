import { Activity, Phone, CalendarCheck, Car, ClipboardCheck, TrendingUp } from "lucide-react";

export default function ManagerFloorHUD({ floorStats }) {
  const { unitsMtd, goalMtd, apptsToday, drivesToday, callsToday, checkoutsDone, expectedToday, pulseFresh = 0, pulseStale = 0, pulseMissing = 0, teamPacePct, paceLabel, expectedPct } = floorStats;

  const paceColor = paceLabel === "On Fire" ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
    : paceLabel === "Behind" || paceLabel === "Struggling" ? "text-red-400 bg-red-500/10 border-red-500/30"
    : "text-blue-400 bg-blue-500/10 border-blue-500/30";

  const tiles = [
    { label: "Team Units MTD", value: `${unitsMtd}`, sub: `/ ${goalMtd} goal`, icon: Car },
    { label: "Appointments Today", value: apptsToday, icon: CalendarCheck },
    { label: "Test Drives Today", value: drivesToday, icon: Activity },
    { label: "Calls Today", value: callsToday, icon: Phone },
    { label: "Checkouts In", value: `${checkoutsDone}`, sub: `/ ${expectedToday} expected`, icon: ClipboardCheck },
    { label: "Pulse Current", value: `${pulseFresh}`, sub: `/ ${expectedToday} · ${pulseStale} stale · ${pulseMissing} missing`, icon: Activity },
  ];

  return (
    <section className="bg-black text-white rounded-2xl p-5 sm:p-6 shadow-lg">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <TrendingUp className="w-6 h-6 text-yellow-400" />
          <div>
            <h2 className="text-xl font-black tracking-tight leading-none">TODAY'S FLOOR</h2>
            <p className="text-[11px] text-slate-400 mt-1">Your team at a glance</p>
          </div>
        </div>
        <div className={`px-4 py-2 rounded-xl border font-black text-sm ${paceColor}`}>
          {paceLabel} · {teamPacePct}% pace
          <span className="block text-[10px] font-medium opacity-80">{expectedPct}% expected for today</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {tiles.map(t => {
          const Icon = t.icon;
          return (
            <div key={t.label} className="rounded-xl bg-white/5 border border-white/10 p-3.5">
              <Icon className="w-5 h-5 text-yellow-400 mb-2" />
              <div className="text-2xl font-black leading-none">{t.value}</div>
              {t.sub && <div className="text-[11px] text-slate-400 mt-0.5">{t.sub}</div>}
              <div className="text-[11px] text-slate-400 mt-1 uppercase tracking-wide">{t.label}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}