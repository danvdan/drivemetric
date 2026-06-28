import { Card, CardContent } from "@/components/ui/card";
import { Zap, TrendingUp, Target, AlertTriangle, Lightbulb, Phone } from "lucide-react";

const paceConfig = {
  "On Fire":   { bg: "bg-emerald-50", border: "border-emerald-300", badge: "bg-emerald-500 text-white", dot: "bg-emerald-500" },
  "On Pace":   { bg: "bg-blue-50",    border: "border-blue-200",    badge: "bg-blue-500 text-white",    dot: "bg-blue-500" },
  "Behind":    { bg: "bg-amber-50",   border: "border-amber-300",   badge: "bg-amber-500 text-white",   dot: "bg-amber-500" },
  "Struggling":{ bg: "bg-red-50",     border: "border-red-300",     badge: "bg-red-500 text-white",     dot: "bg-red-500" },
};

const paceEmoji = {
  "On Fire": "🔥", "On Pace": "✅", "Behind": "⚠️", "Struggling": "🚨"
};

export default function CoachInsightCard({ insight }) {
  const cfg = paceConfig[insight.paceStatus] || paceConfig["On Pace"];

  return (
    <div className={`rounded-2xl border-2 ${cfg.border} ${cfg.bg} overflow-hidden`}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${cfg.dot} animate-pulse`} />
          <span className="font-black text-lg text-slate-800">{insight.salesperson}</span>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${cfg.badge}`}>
            {paceEmoji[insight.paceStatus]} {insight.paceStatus}
          </span>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black text-slate-800">{insight.weeklyScore ?? "—"}</div>
          <div className="text-xs text-slate-400">avg score</div>
        </div>
      </div>

      {/* Headline */}
      <div className="px-5 pb-3">
        <p className="text-sm font-semibold text-slate-700 italic">"{insight.headline}"</p>
      </div>

      {/* Stats row */}
      <div className="flex gap-4 px-5 pb-4">
        <div className="text-center">
          <div className="text-lg font-black text-slate-700">{insight.daysActiveLastWeek ?? 0}</div>
          <div className="text-xs text-slate-400">days active</div>
        </div>
      </div>

      {/* Insight rows */}
      <div className="px-5 pb-5 space-y-3">
        <InsightRow icon={<Phone className="w-4 h-4 text-blue-500" />} label="Call Activity" text={insight.callTrend} />
        <InsightRow icon={<TrendingUp className="w-4 h-4 text-emerald-500" />} label="Closing" text={insight.closingStrength} />
        <InsightRow icon={<AlertTriangle className="w-4 h-4 text-amber-500" />} label="Top Weakness" text={insight.topWeakness} />

        {/* Coaching tip — highlighted */}
        <div className="mt-2 rounded-xl bg-black text-white p-4 flex gap-3">
          <Lightbulb className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold text-yellow-400 uppercase tracking-wide mb-1">Coach's Play This Week</div>
            <p className="text-sm leading-relaxed select-text">{insight.coachingTip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function InsightRow({ icon, label, text }) {
  return (
    <div className="flex gap-3 items-start">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div>
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">{label}: </span>
        <span className="text-sm text-slate-700">{text}</span>
      </div>
    </div>
  );
}