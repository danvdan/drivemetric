import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sparkles, Loader2, AlertTriangle, TrendingUp, DollarSign, Target } from "lucide-react";

export default function AIAnalysisPanel() {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setLoading(true);
    setError("");
    setAnalysis(null);
    try {
      const res = await base44.functions.invoke("analyzePlatform", {});
      const data = res?.data || res;
      if (data?.error) setError(data.error);
      else setAnalysis(data.analysis);
    } catch (e) {
      setError(e?.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold dark:text-white">AI platform analysis</h2>
          <p className="text-sm text-slate-500">On-demand review of growth, revenue, and at-risk dealers.</p>
        </div>
        <Button onClick={run} disabled={loading}>
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" />Analyzing…</>
          ) : (
            <><Sparkles className="w-4 h-4" />Analyze</>
          )}
        </Button>
      </div>

      {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

      {analysis && (
        <div className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-1.5">
              <TrendingUp className="w-4 h-4" /> Growth
            </div>
            <p className="text-sm dark:text-slate-200">{analysis.growthSummary}</p>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-1.5">
              <DollarSign className="w-4 h-4" /> Revenue
            </div>
            <p className="text-sm dark:text-slate-200">{analysis.revenueObservations}</p>
          </Card>
          {analysis.atRiskDealers?.length > 0 && (
            <Card className="p-4 border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-xs font-semibold uppercase mb-2">
                <AlertTriangle className="w-4 h-4" /> At-risk dealers
              </div>
              <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
                {analysis.atRiskDealers.map((d, i) => (
                  <li key={i}>• <b>{d.name}</b> — {d.reason}</li>
                ))}
              </ul>
            </Card>
          )}
          <Card className="p-4">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase mb-2">
              <Target className="w-4 h-4" /> Recommended actions
            </div>
            <ol className="text-sm dark:text-slate-200 space-y-1.5 list-decimal list-inside">
              {analysis.recommendedActions?.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ol>
          </Card>
        </div>
      )}
    </div>
  );
}