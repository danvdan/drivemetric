import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain, RefreshCw, Zap } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import CoachInsightCard from "@/components/CoachInsightCard";
import CoachMemoryStrip from "@/components/CoachMemoryStrip";
import { useTeamMembers } from "@/hooks/useTeamMembers";

export default function CoachDashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [generatingFor, setGeneratingFor] = useState(null);
  const [filter, setFilter] = useState("all");

  const { byName: teamByMember } = useTeamMembers();
  const activeFullNames = new Set();
  const activeFirstNames = new Set();
  Object.values(teamByMember).filter(m => m.active !== false).forEach(m => {
    if (m.full_name) {
      activeFullNames.add(m.full_name.toLowerCase().trim());
      activeFirstNames.add(m.full_name.split(" ")[0].toLowerCase().trim());
    }
  });

  const { data: rawInsights = [], isLoading } = useQuery({
    queryKey: ["salespersonInsights"],
    queryFn: async () => {
      const all = await base44.entities.SalespersonInsight.list("-generatedDate", 50);
      return all.filter(i => i.dealership_id === user.dealership_id);
    },
  });

  // Only show insights for currently active team members (case-insensitive, first-name aware)
  const insights = rawInsights.filter(i => {
    if (activeFullNames.size === 0) return true;
    const sp = (i.salesperson || "").toLowerCase().trim();
    if (!sp) return false;
    return activeFullNames.has(sp) || activeFirstNames.has(sp) || activeFirstNames.has(sp.split(" ")[0]);
  });

  const generateAll = async () => {
    setGenerating(true);
    setGeneratingFor("team");
    await base44.functions.invoke("generateCoachInsights", {});
    await queryClient.invalidateQueries({ queryKey: ["salespersonInsights"] });
    await queryClient.invalidateQueries({ queryKey: ["coachMemory"] });
    setGenerating(false);
    setGeneratingFor(null);
  };

  const generateOne = async (salesperson) => {
    setGenerating(true);
    setGeneratingFor(salesperson);
    await base44.functions.invoke("generateCoachInsights", { salesperson });
    await queryClient.invalidateQueries({ queryKey: ["salespersonInsights"] });
    await queryClient.invalidateQueries({ queryKey: ["coachMemory"] });
    setGenerating(false);
    setGeneratingFor(null);
  };

  const paceOrder = { "On Fire": 0, "On Pace": 1, "Behind": 2, "Struggling": 3 };
  const sorted = [...insights].sort((a, b) => (paceOrder[a.paceStatus] ?? 4) - (paceOrder[b.paceStatus] ?? 4));

  const filtered = filter === "all" ? sorted : sorted.filter(i => i.paceStatus === filter);

  const paceCount = (status) => insights.filter(i => i.paceStatus === status).length;

  if (user && user.role !== "admin") return <Navigate to="/my-dashboard" replace />;

  return (
    <div className="space-y-6 pb-16">
      {/* Hero */}
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Brain className="w-8 h-8 text-yellow-400" />
            <div>
              <h1 className="text-2xl font-black">AI Sales Coach</h1>
              <p className="text-slate-300 text-sm">Personalized insights for every rep, powered by their data.</p>
            </div>
          </div>
          <Button
            onClick={generateAll}
            disabled={generating}
            className="bg-yellow-400 text-black hover:bg-yellow-300 font-black gap-2"
          >
            {generating && generatingFor === "team" ? (
              <><RefreshCw className="w-4 h-4 animate-spin" /> Analyzing Team...</>
            ) : (
              <><Zap className="w-4 h-4" /> Generate All Insights</>
            )}
          </Button>
        </div>

        {/* Summary bar */}
        {insights.length > 0 && (
          <div className="mt-5 grid grid-cols-4 gap-3">
            {[
              { label: "On Fire 🔥", status: "On Fire", color: "text-emerald-400" },
              { label: "On Pace ✅", status: "On Pace", color: "text-blue-400" },
              { label: "Behind ⚠️", status: "Behind", color: "text-amber-400" },
              { label: "Struggling 🚨", status: "Struggling", color: "text-red-400" },
            ].map(({ label, status, color }) => (
              <div key={status} className="text-center">
                <div className={`text-2xl font-black ${color}`}>{paceCount(status)}</div>
                <div className="text-xs text-slate-400">{label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter */}
      {insights.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Filter:</span>
          {["all", "On Fire", "On Pace", "Behind", "Struggling"].map((val) => (
            <button
              key={val}
              onClick={() => setFilter(val)}
              className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all capitalize ${
                filter === val ? "bg-black text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {val === "all" ? "All Reps" : val}
            </button>
          ))}
        </div>
      )}

      {/* Cards */}
      {isLoading ? (
        <div className="text-center text-slate-400 py-12">Loading insights...</div>
      ) : filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((insight) => (
            <div key={insight.id} className="relative group">
              <CoachInsightCard insight={insight} />
              <CoachMemoryStrip repName={insight.salesperson} userId={insight.user_id} />
              <button
                onClick={() => generateOne(insight.salesperson)}
                disabled={generating}
                className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity bg-card border border-slate-200 dark:border-slate-700 rounded-full px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1 shadow-sm"
              >
                {generating && generatingFor === insight.salesperson
                  ? <><RefreshCw className="w-3 h-3 animate-spin" /> Refreshing...</>
                  : <><RefreshCw className="w-3 h-3" /> Refresh</>
                }
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 space-y-4">
          <Brain className="w-16 h-16 mx-auto text-slate-200" />
          <div>
            <h3 className="text-xl font-black text-slate-700">No insights generated yet</h3>
            <p className="text-slate-400 mt-1">Hit "Generate All Insights" to get AI coaching reports for your whole team.</p>
          </div>
          <Button
            onClick={generateAll}
            disabled={generating}
            className="bg-black text-white hover:bg-slate-800 font-bold gap-2"
          >
            {generating ? <><RefreshCw className="w-4 h-4 animate-spin" /> Analyzing...</> : <><Brain className="w-4 h-4" /> Run Team Analysis</>}
          </Button>
        </div>
      )}
    </div>
  );
}