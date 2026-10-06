import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { localDateString } from "@/lib/localDate";
import { trackUsage } from "@/lib/usageTracking";

export default function NeedsAttention({ attentionList, onCoach }) {
  const { user } = useAuth();
  const [nudging, setNudging] = useState(null);
  const [nudged, setNudged] = useState(null);

  const nudge = async (a) => {
    if (nudging || !a.userId) return;
    setNudging(a.name);
    try {
      await base44.entities.CoachingReply.create({
        dealership_id: user?.dealership_id,
        manager_user_id: user?.id,
        user_id: a.userId || null,
        team_member_name: a.name,
        message: "Quick Pulse check — confirm or update your numbers when you get a second so your coaching stays current.",
        status: "sent",
        sent_date: localDateString(),
      });
      void trackUsage(user, "manager_coaching_sent", { kind: "pulse_nudge", rep_user_id: a.userId, rep: a.name });
      setNudged(a.name);
      setTimeout(() => setNudged((n) => n === a.name ? null : n), 1800);
    } catch (e) {
      console.error("Pulse nudge failed", e);
    }
    setNudging(null);
  };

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
            <div className="flex flex-col gap-1.5 shrink-0">
              <Button
                size="sm"
                onClick={() => onCoach(a.name)}
                className="bg-black text-white hover:bg-slate-800 font-black"
              >
                COACH NOW
              </Button>
              {(a.pulseStale || a.pulseMissing) && (
                <button
                  onClick={() => nudge(a)}
                  disabled={nudging === a.name || !a.userId}
                  className="text-[10px] font-black rounded-md border border-amber-300 bg-amber-100 text-amber-800 px-2 py-1.5 disabled:opacity-50"
                >
                  {!a.userId ? "LINK ACCOUNT" : nudged === a.name ? "NUDGED ✓" : nudging === a.name ? "SENDING…" : "NUDGE"}
                </button>
              )}
            </div>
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