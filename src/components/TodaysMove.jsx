import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Zap, ArrowRight, RefreshCw } from "lucide-react";

export default function TodaysMove({ context, onStart }) {
  const ctxKey = JSON.stringify(context);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["todaysMove", ctxKey],
    queryFn: async () => {
      const c = context;
      const firstName = (c.repName || "").split(" ")[0] || "you";
      const prompt = `You are an elite, no-fluff automotive sales coach. Rep: ${c.repName} (address them as ${firstName}).

TODAY (so far):
- Calls made: ${c.todayCalls} / goal ${c.dailyCallGoal || "—"}
- Appointments booked: ${c.todayAppts} / goal ${c.dailyApptGoal || "—"}
- Test drives: ${c.todayDrives} / goal ${c.dailyDriveGoal || "—"}
- Today's checkout submitted: ${c.checkoutComplete ? "Yes" : "No"}
- Today's score: ${c.todayScore ?? "—"} / min required ${c.minDailyScore || "—"}

MONTH TO DATE:
- Cars sold: ${c.monthSales} / goal ${c.monthlyGoal}
- Pace to goal: ${c.pacePct}% of where they should be by today
- Days elapsed: ${c.daysElapsed} / ${c.totalDays}

RECENT CONTEXT:
- Last attack plan: ${c.lastPlan || "—"}
- Latest objection: ${c.lastObjection || "—"}
- Coach's latest read: ${c.coachingSummary || "—"}
- Manager feedback: ${c.managerFeedback || "—"}

Pick the SINGLE most important move ${firstName} should make RIGHT NOW to improve their chance of selling a car today or this month. Be direct, specific and action-based. No motivational fluff. Use their real numbers to justify it.

Return JSON:
- "recommendation": 2-3 sentences, direct, addressing ${firstName}, referencing real numbers and the gap to close.
- "nextAction": ONE concrete imperative sentence (e.g. "Call 12 unsold customers before 4:00 PM.").`;

      const res = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            recommendation: { type: "string" },
            nextAction: { type: "string" },
          },
          required: ["recommendation", "nextAction"],
        },
      });
      return res;
    },
    enabled: !!context?.repName,
    staleTime: 5 * 60 * 1000,
  });

  const recommendation = data?.recommendation;
  const nextAction = data?.nextAction;

  return (
    <section className="rounded-2xl bg-black text-white p-5 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-yellow-400 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5 text-black" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight leading-none">TODAY'S MOVE</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Your coach's #1 priority right now</p>
          </div>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="text-slate-400 hover:text-white disabled:opacity-40 transition-colors"
          aria-label="Regenerate today's move"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 py-6 text-slate-400 text-sm">
          <RefreshCw className="w-4 h-4 animate-spin" /> Analyzing your numbers…
        </div>
      ) : recommendation ? (
        <>
          <p className="text-sm leading-relaxed text-slate-100 select-text">{recommendation}</p>
          <div className="mt-3 rounded-xl bg-yellow-400/10 border border-yellow-400/30 px-3 py-2.5">
            <div className="text-[11px] font-bold text-yellow-400 uppercase tracking-wide mb-0.5">Your Next Action</div>
            <p className="text-sm font-semibold text-white select-text">{nextAction}</p>
          </div>
          <button
            onClick={onStart}
            className="mt-3 w-full flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-sm py-3 rounded-xl transition-colors active:scale-[0.99]"
          >
            START MY ATTACK <ArrowRight className="w-4 h-4" />
          </button>
        </>
      ) : (
        <div className="text-sm text-slate-400 py-4">Couldn't build your move. Tap retry.</div>
      )}
    </section>
  );
}