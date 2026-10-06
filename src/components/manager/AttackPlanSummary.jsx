import { useNavigate } from "react-router-dom";
import { Target, AlertTriangle, CheckCircle2, Sparkles, ArrowRight } from "lucide-react";

export default function AttackPlanSummary({ summary }) {
  const navigate = useNavigate();
  const { pending, helpRequests, aiUpgrades, items } = summary;

  const counts = [
    { label: "Awaiting Review", value: pending, icon: AlertTriangle, color: "text-amber-500", path: "/attack-plans" },
    { label: "Help Requests", value: helpRequests, icon: Target, color: "text-red-500", path: "/" },
    { label: "AI Upgrade Available", value: aiUpgrades, icon: Sparkles, color: "text-yellow-500", path: "/attack-plans" },
  ];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-yellow-500" />
          <h2 className="text-lg font-black text-slate-900 tracking-tight">ATTACK PLAN REVIEW</h2>
        </div>
        <button
          onClick={() => navigate("/attack-plans")}
          className="text-xs font-black text-slate-500 hover:text-black flex items-center gap-1"
        >
          Open Board <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {counts.map(c => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              onClick={() => navigate(c.path)}
              className="rounded-2xl border border-slate-200 bg-card p-4 text-center hover:shadow-md transition-all"
            >
              <Icon className={`w-5 h-5 mx-auto mb-1.5 ${c.color}`} />
              <div className="text-2xl font-black text-slate-900">{c.value}</div>
              <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide">{c.label}</div>
            </button>
          );
        })}
      </div>

      {items.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-card divide-y">
          {items.slice(0, 6).map(it => (
            <button
              key={it.submissionId}
              onClick={() => navigate("/attack-plans")}
              className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 text-left"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-800">{it.name.split(" ")[0]}</span>
                {it.needsHelp && <span className="text-[10px] font-bold text-red-600 bg-red-100 px-1.5 py-0.5 rounded-full">HELP</span>}
                {!it.hasReview && <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded-full">PENDING</span>}
                {it.hasReview && <span className="text-[10px] font-bold text-green-600 bg-green-100 px-1.5 py-0.5 rounded-full">REVIEWED</span>}
              </div>
              <CheckCircle2 className="w-4 h-4 text-slate-300" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}