import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Target, CheckCircle2, AlertTriangle, Eye, Sparkles, MessageSquare } from "lucide-react";

export default function AttackPlanFeedback({ repName }) {
  const { user } = useAuth();

  // Get this rep's recent submissions that have an attack plan
  const { data: myPlanSub = null } = useQuery({
    queryKey: ["myAttackPlanSub", repName, user?.id],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 50);
      const firstName = repName.split(" ")[0].toLowerCase();
      const mine = all.filter(s => {
        if (s.user_id && user?.id && s.user_id === user.id) return true;
        const sp = (s.salesperson || "").toLowerCase();
        return sp === repName.toLowerCase() || sp === firstName;
      });
      // Find the latest one with an attack plan
      return mine.find(s => s.tomorrowAttackPlan) || null;
    },
    enabled: !!repName,
  });

  // Get the manager review for that submission
  const { data: review = null } = useQuery({
    queryKey: ["myAttackPlanReview", myPlanSub?.id],
    queryFn: async () => {
      if (!myPlanSub) return null;
      const all = await base44.entities.AttackPlanReview.list("-created_date", 100);
      return all.find(r => r.checkout_id === myPlanSub.id) || null;
    },
    enabled: !!myPlanSub,
  });

  if (!myPlanSub?.tomorrowAttackPlan) return null;

  const statusConfig = {
    approved: { label: "Approved", icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50", border: "border-green-200" },
    needs_work: { label: "Needs Work", icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200" },
    reviewed: { label: "Reviewed", icon: Eye, color: "text-slate-600", bg: "bg-slate-50", border: "border-slate-200" },
  };

  const status = review?.review_status ? statusConfig[review.review_status] : null;
  const StatusIcon = status?.icon;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <Target className="w-5 h-5 text-yellow-500" />
        <h2 className="text-sm font-black text-slate-700 uppercase tracking-wide">Your Attack Plan</h2>
      </div>

      <Card className="border-slate-200">
        <CardContent className="p-4 space-y-3">
          {/* Date + status */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-semibold">{myPlanSub.date}</span>
            {status && (
              <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full ${status.bg} ${status.border} border`}>
                <StatusIcon className={`w-3.5 h-3.5 ${status.color}`} />
                <span className={`text-xs font-bold ${status.color}`}>{status.label}</span>
              </div>
            )}
          </div>

          {/* The rep's plan */}
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Your Plan for Tomorrow</div>
            <p className="text-sm text-slate-800 select-text">{myPlanSub.tomorrowAttackPlan}</p>
          </div>

          {/* AI-improved plan */}
          {review?.ai_improved_plan && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-yellow-600" />
                <span className="text-xs font-bold text-yellow-700 uppercase tracking-wide">AI-Upgraded Plan</span>
              </div>
              <p className="text-sm text-slate-800 select-text">{review.ai_improved_plan}</p>
            </div>
          )}

          {/* Manager note */}
          {review?.manager_note && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-xs font-bold text-blue-700 uppercase tracking-wide">Manager Note</span>
              </div>
              <p className="text-sm text-slate-800 select-text">{review.manager_note}</p>
            </div>
          )}

          {/* No review yet */}
          {!review && (
            <div className="text-center text-xs text-slate-400 py-1">
              Awaiting manager review — check back for feedback and AI upgrades.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}