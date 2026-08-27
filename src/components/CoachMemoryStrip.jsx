import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Target, CheckCircle2, AlertTriangle, Flame, TrendingDown } from "lucide-react";

// Manager-facing compact strip: current AI focus, active commitment, last result,
// recurring weakness, recent win — so a manager can coach without reading every checkout.
export default function CoachMemoryStrip({ repName, userId }) {
  const { user } = useAuth();
  const { data: memories = [] } = useQuery({
    queryKey: ["coachMemoryMgr", repName, userId],
    queryFn: async () => {
      const all = await base44.entities.CoachMemory.list("-coaching_date", 60);
      const firstName = repName.split(" ")[0].toLowerCase();
      return all.filter(m => {
        if (userId && m.user_id && m.user_id === userId) return true;
        const sp = (m.salesperson || "").toLowerCase();
        return sp === repName.toLowerCase() || sp === firstName;
      });
    },
    enabled: !!repName,
  });

  if (memories.length === 0) return null;

  const active = memories.find(m => m.active !== false && (m.result_status || "pending") === "pending");
  const lastResult = memories.find(m => m.result_status && m.result_status !== "pending");
  const weakness = memories.find(m => m.memory_type === "recurring_weakness");
  const win = memories.find(m => m.memory_type === "win");

  if (!active && !lastResult && !weakness && !win) return null;

  const resultColor = lastResult?.result_status === "achieved" ? "text-emerald-600"
    : lastResult?.result_status === "missed" ? "text-red-500"
    : "text-amber-600";

  return (
    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
      {active && (
        <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
          <Target className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wide">Current focus</div>
            <p className="text-xs text-slate-700 leading-snug line-clamp-2 select-text">{active.commitment}</p>
          </div>
        </div>
      )}
      {lastResult && (
        <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
          {lastResult.result_status === "achieved"
            ? <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            : <AlertTriangle className={`w-4 h-4 ${resultColor} mt-0.5 shrink-0`} />}
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Last commitment</div>
            <p className="text-xs text-slate-700 leading-snug line-clamp-2 select-text">
              {lastResult.commitment} — <span className={`font-bold ${resultColor}`}>{lastResult.result_status.replace("_", " ")}</span>
            </p>
          </div>
        </div>
      )}
      {weakness && (
        <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2">
          <TrendingDown className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-rose-600 uppercase tracking-wide">Recurring weakness</div>
            <p className="text-xs text-slate-700 leading-snug line-clamp-2 select-text">{weakness.commitment}</p>
          </div>
        </div>
      )}
      {win && (
        <div className="flex items-start gap-2 rounded-lg bg-orange-50 border border-orange-200 px-3 py-2">
          <Flame className="w-4 h-4 text-orange-500 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-orange-500 uppercase tracking-wide">Recent win</div>
            <p className="text-xs text-slate-700 leading-snug line-clamp-2 select-text">{win.commitment}</p>
          </div>
        </div>
      )}
    </div>
  );
}