import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { localDateString } from "@/lib/localDate";
import { trackUsage } from "@/lib/usageTracking";
import { Activity, Brain, CalendarCheck, Car, Flame, Phone, RefreshCw, Siren, Wifi, WifiOff } from "lucide-react";

export default function ManagerCockpit({ floorStats, attentionList = [], heatMap = [], summaryContext, onCoach }) {
  const { user } = useAuth();
  const [nudging, setNudging] = useState(false);
  const [nudged, setNudged] = useState(false);
  const topAttention = attentionList[0] || null;

  const winners = useMemo(() => {
    const rank = { "On Fire": 0, "On Pace": 1, "Behind": 2, "Needs Intervention": 3, "Day Off": 4 };
    return [...heatMap]
      .filter(h => h.status === "On Fire" || h.status === "On Pace")
      .sort((a, b) => (rank[a.status] - rank[b.status]) || ((b.pacePct || 0) - (a.pacePct || 0)))
      .slice(0, 3);
  }, [heatMap]);

  const { data: managerMove = "", isLoading, isFetching, refetch } = useQuery({
    queryKey: ["managerMove", summaryContext],
    queryFn: async () => {
      if (!summaryContext) return "";
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are the floor manager's no-fluff automotive sales co-pilot. Read the live floor context below and give the manager the SINGLE highest-value action to take right now.

Rules:
- 1-2 sentences maximum.
- Name the salesperson when one rep clearly deserves first attention.
- If that rep's Pulse is stale or missing, do NOT diagnose their performance from old data. Tell the manager to get a current Pulse first.
- If live data is current, distinguish execution problems from technique problems.
- Prioritize manager-help requests and meaningful deal/customer intervention over routine administration.
- Be direct and concrete. No generic motivation.

${summaryContext}

Return only the manager action, no heading.`,
      });
      return typeof result === "string" ? result : result?.answer || "";
    },
    enabled: !!summaryContext,
    staleTime: 3 * 60 * 1000,
  });

  const nudgeTop = async () => {
    if (!topAttention || nudging || !topAttention.userId) return;
    setNudging(true);
    try {
      await base44.entities.CoachingReply.create({
        dealership_id: user?.dealership_id,
        manager_user_id: user?.id,
        user_id: topAttention.userId || null,
        team_member_name: topAttention.name,
        message: "Quick Pulse check — confirm or update your numbers when you get a second so your coaching stays current.",
        status: "sent",
        sent_date: localDateString(),
      });
      void trackUsage(user, "manager_coaching_sent", { kind: "pulse_nudge", rep_user_id: topAttention.userId, rep: topAttention.name });
      setNudged(true);
      setTimeout(() => setNudged(false), 1800);
    } catch (e) {
      console.error("Manager cockpit nudge failed", e);
    }
    setNudging(false);
  };

  const metrics = [
    { label: "Units MTD", value: `${floorStats.unitsMtd}/${floorStats.goalMtd}`, icon: Car },
    { label: "Calls", value: floorStats.callsToday, icon: Phone },
    { label: "Appts", value: floorStats.apptsToday, icon: CalendarCheck },
    { label: "Drives", value: floorStats.drivesToday, icon: Activity },
  ];

  return (
    <section className="rounded-2xl bg-black text-white shadow-xl overflow-hidden">
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Siren className="w-5 h-5 text-yellow-400" />
              <h2 className="text-xl font-black tracking-tight">FLOOR COMMAND</h2>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">The 10-second manager read</p>
          </div>
          <div className={`shrink-0 rounded-xl border px-3 py-2 text-right ${
            floorStats.paceLabel === "On Fire" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : floorStats.paceLabel === "Behind" || floorStats.paceLabel === "Struggling" ? "border-red-500/30 bg-red-500/10 text-red-300"
              : "border-blue-500/30 bg-blue-500/10 text-blue-300"
          }`}>
            <div className="text-sm font-black">{floorStats.paceLabel}</div>
            <div className="text-[10px] opacity-80">{floorStats.teamPacePct}% team pace</div>
          </div>
        </div>

        <div className="rounded-xl border border-yellow-400/30 bg-yellow-400/10 p-3.5 mb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-black text-yellow-400 uppercase tracking-wide">
                <Brain className="w-3.5 h-3.5" /> Manager Move
              </div>
              {isLoading ? (
                <div className="flex items-center gap-2 text-sm text-slate-400 mt-1.5"><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Reading the floor…</div>
              ) : (
                <p className="text-sm font-semibold text-white leading-relaxed mt-1 select-text">{managerMove || "No urgent move yet. Keep the floor current and coach the next exception."}</p>
              )}
            </div>
            <button onClick={() => refetch()} disabled={isFetching} className="shrink-0 text-slate-400 hover:text-white disabled:opacity-40" aria-label="Refresh manager move">
              <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-4">
          {metrics.map(m => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="rounded-xl border border-white/10 bg-white/5 px-2 py-3 text-center min-w-0">
                <Icon className="w-4 h-4 text-yellow-400 mx-auto mb-1" />
                <div className="text-lg sm:text-xl font-black leading-none tabular-nums truncate">{m.value}</div>
                <div className="text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-wide mt-1">{m.label}</div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <FreshnessTile label="Current" value={floorStats.pulseFresh || 0} mode="current" />
          <FreshnessTile label="Stale" value={floorStats.pulseStale || 0} mode="stale" />
          <FreshnessTile label="Missing" value={floorStats.pulseMissing || 0} mode="missing" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-wide mb-2">Needs You First</div>
            {topAttention ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-xl leading-none">{topAttention.icon}</span>
                  <div className="min-w-0">
                    <div className="font-black text-sm truncate">{topAttention.name}</div>
                    <div className="text-[11px] text-slate-300 leading-snug">{topAttention.reason}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <button onClick={() => onCoach?.(topAttention.name)} className="rounded-lg bg-yellow-400 text-black text-xs font-black py-2.5">COACH NOW</button>
                  {(topAttention.pulseStale || topAttention.pulseMissing) ? (
                    <button onClick={nudgeTop} disabled={nudging || !topAttention.userId} className="rounded-lg border border-amber-400/40 bg-amber-400/10 text-amber-300 text-xs font-black py-2.5 disabled:opacity-50">
                      {!topAttention.userId ? "LINK ACCOUNT" : nudged ? "NUDGED ✓" : nudging ? "SENDING…" : "NUDGE"}
                    </button>
                  ) : (
                    <button onClick={() => onCoach?.(topAttention.name)} className="rounded-lg border border-white/15 bg-white/5 text-white text-xs font-black py-2.5">OPEN REP</button>
                  )}
                </div>
              </>
            ) : (
              <div className="text-sm text-emerald-300 font-bold">No urgent intervention right now.</div>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase tracking-wide mb-2"><Flame className="w-3.5 h-3.5 text-orange-400" /> Winning Now</div>
            {winners.length > 0 ? (
              <div className="space-y-2">
                {winners.map(w => (
                  <button key={w.name} onClick={() => onCoach?.(w.name)} className="w-full flex items-center justify-between gap-2 text-left rounded-lg bg-white/5 px-2.5 py-2 hover:bg-white/10">
                    <div className="min-w-0">
                      <div className="text-sm font-black truncate">{w.name.split(" ")[0]}</div>
                      <div className="text-[10px] text-slate-400">{w.unitsMtd}/{w.goalMtd} units · {w.avgScore || "—"} avg score</div>
                    </div>
                    <span className={`text-[10px] font-black shrink-0 ${w.status === "On Fire" ? "text-emerald-300" : "text-blue-300"}`}>{w.status.toUpperCase()}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-400">No clear winner signal yet.</div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function FreshnessTile({ label, value, mode }) {
  const current = mode === "current";
  const Icon = current ? Wifi : WifiOff;
  const cls = current ? "text-emerald-300 border-emerald-500/20 bg-emerald-500/10" : mode === "stale" ? "text-amber-300 border-amber-500/20 bg-amber-500/10" : "text-slate-300 border-white/10 bg-white/5";
  return (
    <div className={`rounded-lg border px-2 py-2 flex items-center justify-center gap-2 ${cls}`}>
      <Icon className="w-3.5 h-3.5" />
      <span className="text-sm font-black tabular-nums">{value}</span>
      <span className="text-[9px] font-black uppercase tracking-wide">{label}</span>
    </div>
  );
}
