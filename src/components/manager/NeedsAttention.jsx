import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NeedsAttention({ attentionList, onCoach }) {
  if (!attentionList || attentionList.length === 0) {
    return (
      <section className="space-y-3">
        <Header />
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <p className="text-sm font-bold text-emerald-700">Everyone's on track. No one needs you right now. 🎯</p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <Header count={attentionList.length} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {attentionList.map((a) => (
          <div
            key={a.name}
            className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
              a.priority <= 2 ? "border-red-300 bg-red-50"
              : a.priority <= 4 ? "border-amber-300 bg-amber-50"
              : "border-slate-200 bg-card"
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <span className="text-2xl leading-none mt-0.5">{a.icon}</span>
              <div className="min-w-0">
                <div className="font-black text-sm text-slate-900 truncate">{a.name}</div>
                <div className="text-xs text-slate-600 leading-snug select-text">{a.reason}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{a.unitsMtd}/{a.goalMtd} units · {a.pacePct ?? "—"}% pace</div>
                {a.pulseLabel && <div className="text-[11px] text-slate-500 mt-0.5">{a.pulseLabel}</div>}
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => onCoach(a.name)}
              className="bg-black text-white hover:bg-slate-800 shrink-0 font-black"
            >
              COACH NOW
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}

function Header({ count }) {
  return (
    <div className="flex items-center gap-2">
      <AlertTriangle className="w-5 h-5 text-red-500" />
      <h2 className="text-lg font-black text-slate-900 tracking-tight">NEEDS ATTENTION</h2>
      {count != null && <span className="text-xs font-bold text-slate-400">· {count} reps</span>}
    </div>
  );
}