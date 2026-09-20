import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Zap, ArrowRight, RefreshCw } from "lucide-react";
import { localDateString } from "@/lib/localDate";
import { findActiveCommitmentDupe } from "@/lib/coachMemory";

export default function TodaysMove({ context, memoryContext = "", onStart, children }) {
  const { user } = useAuth();
  const ctxKey = JSON.stringify(context) + "|" + memoryContext;
  const savedRef = useRef(new Set());

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["todaysMove", ctxKey],
    queryFn: async () => {
      const c = context;
      const firstName = (c.repName || "").split(" ")[0] || "you";
      const prompt = `You are an elite, no-fluff automotive sales coach. Rep: ${c.repName} (address them as ${firstName}).

COACHING PERSONALITY:
- Direct, constructive, numbers-driven, action-oriented. Encouraging without babying.
- If activity targets are being missed, do NOT invent new sales strategies — tell them EXECUTION is the issue and give a specific activity fix.
- If activity is fine but results lag, coach TECHNIQUE (a strategy problem).
- Never say "Keep pushing", "Stay motivated", or "You've got this" unless paired with a specific measurable action.

TODAY (so far):
- Calls made: ${c.todayCalls} / goal ${c.dailyCallGoal || "—"}
- Appointments booked: ${c.todayAppts} / goal ${c.dailyApptGoal || "—"}
- Test drives: ${c.todayDrives} / goal ${c.dailyDriveGoal || "—"}
- Today's checkout submitted: ${c.checkoutComplete ? "Yes" : "No"}
- Today's score: ${c.todayScore ?? "—"} / min required ${c.minDailyScore || "—"}
- Live Pulse exists: ${c.pulseExists ? "Yes" : "No"}
- Live Pulse freshness: ${c.pulseFreshness || "Unknown"}

MONTH TO DATE:
- Cars sold: ${c.monthSales} / goal ${c.monthlyGoal}
- Pace to goal: ${c.pacePct}% of where they should be by today
- Days elapsed: ${c.daysElapsed} / ${c.totalDays}

RECENT CONTEXT:
- Last attack plan: ${c.lastPlan || "—"}
- Latest objection: ${c.lastObjection || "—"}
- Coach's latest read: ${c.coachingSummary || "—"}
- Manager feedback: ${c.managerFeedback || "—"}
${memoryContext ? "\nRECENT COACHING MEMORY (last 14 days):\n" + memoryContext : ""}

DATA FRESHNESS RULE:
- If Live Pulse is missing or stale AND today's checkout is not complete, do NOT present the current activity numbers as if they are definitely current.
- In that case, clearly say the latest numbers may be old and make the next action "Update your Pulse" (or equivalent) before diagnosing an execution or technique problem.
- If Pulse is fresh/confirmed, coach confidently from the live numbers.

Pick the SINGLE most important move ${firstName} should make RIGHT NOW to improve their chance of selling a car today or this month. If there is an unmet prior commitment from the coaching memory, hold them to it (e.g. "Yesterday we committed to 30 calls. You finished at 17. Execution is the issue — get the first 15 done before lunch.").

Return JSON:
- "recommendation": 2-3 sentences, direct, addressing ${firstName}, referencing real numbers and the gap to close.
- "nextAction": ONE concrete imperative sentence (e.g. "Call 12 unsold customers before 4:00 PM.").
- "commitments": An array (0-2 items) of SPECIFIC MEASURABLE commitments you are assigning for today/tomorrow. Each as { commitment, target_metric: one of "calls"|"appointments"|"test_drives"|"hot_followups"|"sold"|"other", target_value: number, due_date: "YYYY-MM-DD" }. Only include commitments that are concrete and measurable (e.g. "Make 25 calls tomorrow"). Empty array if none.`;

      const res = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            recommendation: { type: "string" },
            nextAction: { type: "string" },
            commitments: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  commitment: { type: "string" },
                  target_metric: { type: "string" },
                  target_value: { type: "number" },
                  due_date: { type: "string" },
                },
              },
            },
          },
        },
      });
      return res;
    },
    enabled: !!context?.repName,
    staleTime: 5 * 60 * 1000,
  });

  // Existing coaching memory (shared query key — dedupes with AskCoach / MyStats).
  const { data: memories = [] } = useQuery({
    queryKey: ["coachMemory", context?.repName, user?.id],
    queryFn: async () => {
      const all = await base44.entities.CoachMemory.list("-coaching_date", 60);
      const firstName = (context?.repName || "").split(" ")[0].toLowerCase();
      return all.filter((m) => {
        if (m.user_id && user?.id && m.user_id === user.id) return true;
        const sp = (m.salesperson || "").toLowerCase();
        return sp === (context?.repName || "").toLowerCase() || sp === firstName;
      });
    },
    enabled: !!context?.repName && !!user?.id,
  });

  // Persist measurable commitments to CoachMemory (persistently deduped).
  useEffect(() => {
    const commitments = data?.commitments;
    if (!commitments || !Array.isArray(commitments) || commitments.length === 0 || !user?.id) return;
    (async () => {
      const today = localDateString();
      for (const c of commitments) {
        if (!c.commitment) continue;
        const due = c.due_date || today;
        // Persistent dedup: skip if an identical active commitment already exists.
        if (findActiveCommitmentDupe(memories, { target_metric: c.target_metric, due_date: due, commitment: c.commitment })) continue;
        if (savedRef.current.has(c.commitment)) continue;
        savedRef.current.add(c.commitment);
        try {
          await base44.entities.CoachMemory.create({
            dealership_id: user.dealership_id || null,
            user_id: user.id,
            salesperson: context.repName,
            coaching_date: today,
            memory_type: "commitment",
            commitment: c.commitment,
            target_metric: c.target_metric || "other",
            target_value: Number(c.target_value) || 0,
            due_date: due,
            result_status: "pending",
            source_type: "todays_move",
            active: true,
          });
        } catch (e) {
          console.error("Failed to save coaching commitment:", e);
        }
      }
    })();
  }, [data, user?.id, context.repName, memories]);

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
          {children}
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