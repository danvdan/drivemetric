import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Brain, RefreshCw } from "lucide-react";

export default function ManagerDailySummary({ summaryContext }) {
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const ranRef = useRef(false);

  const generate = async () => {
    if (!summaryContext) return;
    setLoading(true);
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are the floor manager's AI co-pilot at a car dealership. Based on the live floor data below, write a 3-5 sentence briefing titled "WHAT THE FLOOR IS TELLING YOU". Be direct, specific, and action-oriented. Name reps when relevant. Prioritize problems and the single most important action the manager should take right now. No fluff, no generic advice.\n\n${summaryContext}`,
      });
      setSummary(res || "");
    } catch (e) {
      setSummary("Couldn't generate the floor summary right now. Try again.");
    }
    setLoading(false);
  };

  // Auto-generate once on mount
  useEffect(() => {
    if (ranRef.current || !summaryContext) return;
    ranRef.current = true;
    generate();
  }, [summaryContext]);

  return (
    <section className="rounded-2xl bg-gradient-to-br from-slate-900 to-black text-white p-5 sm:p-6 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-yellow-400 flex items-center justify-center shrink-0">
            <Brain className="w-5 h-5 text-black" />
          </div>
          <div>
            <h2 className="text-base font-black tracking-tight leading-none">WHAT THE FLOOR IS TELLING YOU</h2>
            <p className="text-[11px] text-slate-400 mt-1">AI briefing from today's live data</p>
          </div>
        </div>
        <button onClick={generate} disabled={loading} className="text-slate-300 hover:text-white disabled:opacity-40" aria-label="Regenerate summary">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-slate-400 text-sm">
          <RefreshCw className="w-4 h-4 animate-spin" /> Reading the floor…
        </div>
      ) : summary ? (
        <p className="text-sm leading-relaxed text-slate-100 select-text">{summary}</p>
      ) : (
        <p className="text-sm text-slate-400 py-3">No summary yet.</p>
      )}
    </section>
  );
}