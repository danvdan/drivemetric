import { Flame, CheckCircle2, AlertTriangle, Siren, Umbrella } from "lucide-react";

const STATUS_STYLE = {
  "On Fire": { icon: Flame, ring: "border-emerald-400 bg-emerald-50", dot: "bg-emerald-500", text: "text-emerald-700" },
  "On Pace": { icon: CheckCircle2, ring: "border-blue-300 bg-blue-50", dot: "bg-blue-500", text: "text-blue-700" },
  "Behind": { icon: AlertTriangle, ring: "border-amber-300 bg-amber-50", dot: "bg-amber-500", text: "text-amber-700" },
  "Needs Intervention": { icon: Siren, ring: "border-red-400 bg-red-50", dot: "bg-red-500", text: "text-red-700" },
  "Day Off": { icon: Umbrella, ring: "border-slate-300 bg-slate-50", dot: "bg-slate-400", text: "text-slate-500" },
};
const ORDER = ["Needs Intervention", "Behind", "On Pace", "On Fire", "Day Off"];

export default function TeamHeatMap({ heatMap, onSelect }) {
  const sorted = [...heatMap].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Flame className="w-5 h-5 text-orange-500" />
        <h2 className="text-lg font-black text-slate-900 tracking-tight">TEAM HEAT MAP</h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {sorted.map(h => {
          const s = STATUS_STYLE[h.status];
          const Icon = s.icon;
          return (
            <button
              key={h.name}
              onClick={() => onSelect(h.name)}
              className={`text-left rounded-2xl border-2 p-3.5 transition-all hover:shadow-md active:scale-[0.98] ${s.ring}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-black text-sm text-slate-900 truncate">{h.name.split(" ")[0]}</span>
                <Icon className={`w-4 h-4 ${s.text} shrink-0`} />
              </div>
              <div className="flex items-center gap-1.5 mb-2">
                <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                <span className={`text-[11px] font-bold uppercase tracking-wide ${s.text}`}>{h.status}</span>
              </div>
              <div className="grid grid-cols-4 gap-1 text-center">
                <Metric label="Units" value={`${h.unitsMtd}/${h.goalMtd}`} />
                <Metric label="Pace" value={`${h.pacePct ?? "—"}%`} />
                <Metric label="AvgScore" value={h.avgScore || "—"} />
                <Metric label="Days" value={h.workingDays7 > 0 ? `${h.activeDays}/${h.workingDays7}` : "—"} />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-lg bg-white/60 px-1 py-1">
      <div className="text-[11px] font-bold text-slate-700 leading-none">{value}</div>
      <div className="text-[9px] text-slate-400 uppercase tracking-wide mt-0.5">{label}</div>
    </div>
  );
}