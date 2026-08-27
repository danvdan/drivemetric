import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brain, Send, Sparkles, RefreshCw } from "lucide-react";
import { formatMemoryContext, findActiveCommitmentDupe } from "@/lib/coachMemory";
import { localDateString } from "@/lib/localDate";
import { useTeamMembers, useDealershipSettings } from "@/hooks/useTeamMembers";
import { useMyPulse } from "@/hooks/usePulse";
import { currentDayActivity } from "@/lib/livePulse";
import { liveContextString } from "@/lib/liveCoaching";

const QUICK_PROMPTS = [
  "What should I do right now?",
  "Why am I behind?",
  "Help me with an objection",
  "How do I get another appointment?",
  "Am I on pace?",
  "What should I do tomorrow?",
];

export default function AskCoach({ repName }) {
  const { user } = useAuth();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const savedRef = useRef(new Set());

  // Recent stats for AI context
  const { data: stats } = useQuery({
    queryKey: ["coachContext", repName, user?.id],
    queryFn: async () => {
      const [subs, sales] = await Promise.all([
        base44.entities.EndOfDaySubmission.list("-date", 30),
        base44.entities.CarSale.list("-date", 30),
      ]);
      const firstName = repName.split(" ")[0].toLowerCase();
      const mySubs = subs.filter(s => {
        if (s.user_id && user?.id && s.user_id === user.id) return true;
        const sp = (s.salesperson || "").toLowerCase();
        return sp === repName.toLowerCase() || sp === firstName;
      });
      const mySales = sales.filter(s => {
        if (s.user_id && user?.id && s.user_id === user.id) return true;
        const sp = (s.salesperson || "").toLowerCase();
        return sp === repName.toLowerCase() || sp === firstName;
      });

      const now = new Date();
      const monthStart = localDateString(undefined, new Date(now.getFullYear(), now.getMonth(), 1));
      const monthSubs = mySubs.filter(s => s.date >= monthStart);
      const monthSales = mySales.filter(s => !s.voided && s.date >= monthStart);

      return {
        monthCalls: monthSubs.reduce((a, s) => a + (Number(s.callsMade) || 0), 0),
        monthAppts: monthSubs.reduce((a, s) => a + (Number(s.appointmentsBooked) || 0), 0),
        monthDrives: monthSubs.reduce((a, s) => a + (Number(s.testDrives) || 0), 0),
        monthSales: monthSales.length,
        avgScore: monthSubs.length > 0 ? Math.round(monthSubs.reduce((a, s) => a + (Number(s.score) || 0), 0) / monthSubs.length) : 0,
        daysActive: monthSubs.length,
        lastObjection: mySubs.find(s => s.objections)?.objections || "None",
        lastPlan: mySubs.find(s => s.tomorrowAttackPlan)?.tomorrowAttackPlan || "None",
      };
    },
    enabled: !!repName,
  });

  // Coaching memory for AI context (shared query key — react-query dedupes with MyStats).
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
    enabled: !!repName && !!user?.id,
  });

  const memoryContext = formatMemoryContext(memories);

  // Live Pulse context — current-day activity + time-aware verdict
  const { byName: teamByMember } = useTeamMembers();
  const teamMember = teamByMember[repName];
  const { settings } = useDealershipSettings();
  const { pulse } = useMyPulse(localDateString());
  const today = localDateString();
  const { data: todaySub } = useQuery({
    queryKey: ["submission", repName, today],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.filter({ salesperson: repName, date: today });
      return all[0] || null;
    },
    enabled: !!repName,
  });
  const liveActivity = currentDayActivity(pulse, todaySub);
  const liveContext = liveContextString(
    { calls: liveActivity.calls, appts: liveActivity.appts, drives: liveActivity.drives, units: liveActivity.units },
    { callGoal: teamMember?.daily_call_goal || 0, apptGoal: teamMember?.daily_appointment_goal || 0, driveGoal: teamMember?.daily_test_drive_goal || 0 },
    settings
  );

  const askCoach = async (promptText) => {
    const q = (promptText || question).trim();
    if (!q || loading) return;
    setLoading(true);
    setQuestion(q);

    try {
      const context = stats || {};
      const firstName = (repName || "").split(" ")[0] || "you";
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are an elite automotive sales coach. A sales rep named ${repName} (address them as ${firstName}) is asking for your advice.

COACHING PERSONALITY:
- Direct, constructive, numbers-driven, action-oriented. Encouraging without babying.
- If activity is fine but results lag, coach TECHNIQUE (strategy problem).
- If activity is low, do NOT invent new strategies — tell them EXECUTION is the issue and give a specific activity fix.
- Never say "Keep pushing", "Stay motivated", or "You've got this" unless paired with a specific measurable action.

HERE IS THEIR RECENT PERFORMANCE DATA (this month):
- Calls made: ${context.monthCalls || 0}
- Appointments booked: ${context.monthAppts || 0}
- Test drives: ${context.monthDrives || 0}
- Cars sold: ${context.monthSales || 0}
- Average daily score: ${context.avgScore || 0}/100
- Days active this month: ${context.daysActive || 0}
- Latest objection reported: ${context.lastObjection}
- Their latest attack plan: ${context.lastPlan}
${liveContext ? "\n" + liveContext : ""}
${memoryContext ? "\nRECENT COACHING MEMORY (last 14 days):\n" + memoryContext : ""}

REP'S QUESTION: "${q}"

Give a direct, specific, actionable answer. Use their real numbers to make it personal. Be concise (3-5 sentences max). If a prior coaching commitment is relevant, hold them to it. End with one concrete action they should take TODAY.

Return JSON:
- "answer": your coaching answer (the text the rep will see).
- "commitments": an array (0-2 items) of SPECIFIC MEASURABLE commitments you are assigning, each as { commitment, target_metric: one of "calls"|"appointments"|"test_drives"|"hot_followups"|"sold"|"other", target_value: number, due_date: "YYYY-MM-DD" }. Only include concrete measurable commitments. Empty array if none.`,
        response_json_schema: {
          type: "object",
          properties: {
            answer: { type: "string" },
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

      const answerText = result?.answer || "";
      setAnswer(answerText);
      setHistory(prev => [...prev, { question: q, answer: answerText }]);

      // Persist measurable commitments to memory (deduped within session).
      const commitments = result?.commitments;
      if (Array.isArray(commitments) && user?.id) {
        const today = localDateString();
        for (const c of commitments) {
          if (!c.commitment) continue;
          const due = c.due_date || today;
          if (findActiveCommitmentDupe(memories, { target_metric: c.target_metric, due_date: due, commitment: c.commitment })) continue;
          if (savedRef.current.has(c.commitment)) continue;
          savedRef.current.add(c.commitment);
          try {
            await base44.entities.CoachMemory.create({
              dealership_id: user.dealership_id || null,
              user_id: user.id,
              salesperson: repName,
              coaching_date: today,
              memory_type: "commitment",
              commitment: c.commitment,
              target_metric: c.target_metric || "other",
              target_value: Number(c.target_value) || 0,
              due_date: due,
              result_status: "pending",
              source_type: "ask_coach",
              active: true,
            });
          } catch (e) {
            console.error("Failed to save commitment from Ask Coach:", e);
          }
        }
      }
    } catch (e) {
      setAnswer("Sorry, I couldn't process that right now. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <Brain className="w-5 h-5 text-yellow-500" />
        <h2 className="text-sm font-black text-slate-700 uppercase tracking-wide">Ask Coach</h2>
      </div>

      <Card className="border-yellow-200 bg-gradient-to-b from-yellow-50/50 to-white">
        <CardContent className="p-4 space-y-3">
          {history.length > 0 && (
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {history.map((h, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-end">
                    <div className="bg-slate-800 text-white rounded-2xl rounded-br-md px-4 py-2 max-w-[85%]">
                      <p className="text-sm select-text">{h.question}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-2xl rounded-tl-md px-4 py-2 max-w-[85%]">
                      <p className="text-sm text-slate-800 leading-relaxed select-text">{h.answer}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {history.length === 0 && !loading && (
            <div className="space-y-2">
              <p className="text-sm text-slate-500 text-center py-2">
                Ask me anything about your sales performance, techniques, or strategy.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => askCoach(p)}
                    className="text-left text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2.5 hover:border-yellow-300 hover:bg-yellow-50 transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-2 py-3">
              <RefreshCw className="w-4 h-4 text-yellow-500 animate-spin" />
              <span className="text-sm text-slate-500">Coach is thinking...</span>
            </div>
          )}

          <div className="flex gap-2 pt-2 border-t border-slate-100">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && askCoach()}
              placeholder="Type your question..."
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:border-yellow-400"
            />
            <Button
              size="icon"
              onClick={() => askCoach()}
              disabled={loading || !question.trim()}
              className="bg-yellow-400 text-black hover:bg-yellow-300 shrink-0"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}