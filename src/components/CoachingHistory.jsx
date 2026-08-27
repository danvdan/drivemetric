import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { History, CheckCircle2, AlertTriangle, Flame, Target, Clock } from "lucide-react";

function statusVisual(status) {
  switch (status) {
    case "achieved":
      return { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50", label: "Hit" };
    case "partially_achieved":
      return { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50", label: "Partial" };
    case "missed":
      return { icon: AlertTriangle, color: "text-red-500", bg: "bg-red-50", label: "Missed" };
    case "pending":
      return { icon: Clock, color: "text-blue-500", bg: "bg-blue-50", label: "Open" };
    default:
      return { icon: Clock, color: "text-slate-400", bg: "bg-slate-50", label: status };
  }
}

function memoryVisual(memory) {
  if (memory.memory_type === "win") return { icon: Flame, color: "text-orange-500", bg: "bg-orange-50", label: "Win" };
  if (memory.memory_type === "recurring_weakness") return { icon: Target, color: "text-rose-600", bg: "bg-rose-50", label: "Focus" };
  return statusVisual(memory.result_status || "pending");
}

export default function CoachingHistory({ repName }) {
  const { user } = useAuth();
  const { data: memories = [] } = useQuery({
    queryKey: ["coachMemory", repName, user?.id],
    queryFn: async () => {
      const all = await base44.entities.CoachMemory.list("-coaching_date", 60);
      const firstName = repName.split(" ")[0].toLowerCase();
      return all.filter(m => {
        if (m.user_id && user?.id && m.user_id === user.id) return true;
        const sp = (m.salesperson || "").toLowerCase();
        return sp === repName.toLowerCase() || sp === firstName;
      });
    },
    enabled: !!repName,
  });

  if (memories.length === 0) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 px-1">
          <History className="w-5 h-5 text-slate-400" />
          <h2 className="text-sm font-black text-slate-700 uppercase tracking-wide">Coaching History</h2>
        </div>
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-5 text-center">
          <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto select-text">No coaching history yet. Complete your first few daily checkouts and your coach will start tracking commitments against your real numbers.</p>
        </div>
      </div>
    );
  }

  const recent = memories.slice(0, 12);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <History className="w-5 h-5 text-slate-500" />
        <h2 className="text-sm font-black text-slate-700 uppercase tracking-wide">Coaching History</h2>
      </div>
      <Card>
        <CardContent className="p-3 sm:p-4 space-y-2">
          {recent.map((m) => {
            const v = memoryVisual(m);
            const Icon = v.icon;
            return (
              <div key={m.id} className={`flex items-start gap-2.5 rounded-lg ${v.bg} px-3 py-2`}>
                <Icon className={`w-4 h-4 ${v.color} mt-0.5 shrink-0`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 leading-snug select-text">{m.commitment}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-[11px] font-bold uppercase tracking-wide ${v.color}`}>{v.label}</span>
                    {m.result_value != null && (
                      <span className="text-[11px] text-slate-400">
                        {m.result_value} / {m.target_value || "—"} {m.target_metric || ""}
                      </span>
                    )}
                    {m.coaching_date && (
                      <span className="text-[11px] text-slate-400">{m.coaching_date.slice(5)}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}