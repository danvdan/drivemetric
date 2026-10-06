import { useState } from "react";
import { localDateString } from "@/lib/localDate";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { Navigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Target, CheckCircle2, AlertTriangle, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { trackUsage } from "@/lib/usageTracking";


function AttackPlanCard({ submission, review, onReview }) {
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState(review?.manager_note || "");
  const [status, setStatus] = useState(review?.review_status || "reviewed");
  const [saving, setSaving] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiPlan, setAiPlan] = useState(review?.ai_improved_plan || "");

  const handleSave = async () => {
    setSaving(true);
    await onReview({ submission, note, status, aiPlan });
    setSaving(false);
  };

  const handleGenerateAI = async () => {
    setGeneratingAI(true);
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are an elite automotive sales coach. A salesperson wrote the following attack plan for tomorrow:

"${submission.tomorrowAttackPlan}"

Their recent context:
- Sold car today: ${submission.soldCarToday ? "Yes" : "No"}
- Calls made today: ${submission.callsMade || 0}
- Test drives today: ${submission.testDrives || 0}
- Objections noted: ${submission.objections || "None"}

Rewrite this as a stronger, more specific, high-energy attack plan for tomorrow. Make it concrete with clear first moves, follow-up targets, and specific actions. Keep it under 3 sentences. Be direct and action-focused.`,
    });
    setAiPlan(result);
    setGeneratingAI(false);
  };

  const statusConfig = {
    approved: { label: "Approved ✅", className: "bg-green-600 text-white border-green-600" },
    needs_work: { label: "Needs Work ⚠️", className: "bg-amber-500 text-white border-amber-500" },
    reviewed: { label: "Reviewed 👀", className: "bg-slate-600 text-white border-slate-600" },
  };

  return (
    <Card className={`border-l-4 ${review?.review_status === "approved" ? "border-l-green-500" : review?.review_status === "needs_work" ? "border-l-amber-500" : "border-l-slate-300"}`}>
      <CardContent className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="font-black text-slate-900">{submission.salesperson}</div>
            <div className="text-xs text-slate-400">{submission.date}</div>
          </div>
          <div className="flex items-center gap-2">
            {submission.soldCarToday && (
              <span className="text-xs font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">🚗 Sold</span>
            )}
            {submission.managerHelpNeeded && (
              <span className="text-xs font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded-full">🆘 Help Needed</span>
            )}
            <button onClick={() => setExpanded(!expanded)} className="text-slate-400 hover:text-slate-700">
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Attack Plan */}
        <div className="bg-slate-50 rounded-lg p-3">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Tomorrow's Attack Plan</div>
          <p className="text-sm text-slate-800">{submission.tomorrowAttackPlan || <span className="italic text-slate-400">No plan submitted.</span>}</p>
        </div>

        {/* AI Improved Plan */}
        {aiPlan && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="text-xs font-semibold text-yellow-700 uppercase tracking-wide mb-1">⚡ AI-Strengthened Plan</div>
            <p className="text-sm text-slate-800">{aiPlan}</p>
          </div>
        )}

        {/* Expanded details */}
        {expanded && (
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Calls", val: submission.callsMade || 0 },
              { label: "Test Drives", val: submission.testDrives || 0 },
              { label: "Appts", val: submission.appointmentsBooked || 0 },
            ].map(({ label, val }) => (
              <div key={label} className="bg-slate-100 rounded-lg py-2">
                <div className="font-black text-lg">{val}</div>
                <div className="text-xs text-slate-500">{label}</div>
              </div>
            ))}
            {submission.objections && (
              <div className="col-span-3 bg-red-50 border border-red-100 rounded-lg p-2 text-xs text-red-700">
                <strong>Objections:</strong> {submission.objections}
              </div>
            )}
          </div>
        )}

        {/* Manager actions */}
        <div className="space-y-2 pt-1 border-t border-slate-100">
          <div className="flex gap-2 flex-wrap">
            {Object.entries(statusConfig).map(([val, { label, className }]) => (
              <button
                key={val}
                onClick={() => setStatus(val)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 transition-all ${status === val ? className : "bg-white text-slate-600 border-slate-200"}`}
              >
                {label}
              </button>
            ))}
            <button
              onClick={handleGenerateAI}
              disabled={generatingAI || !submission.tomorrowAttackPlan}
              className="ml-auto px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-yellow-400 text-yellow-700 hover:bg-yellow-50 flex items-center gap-1"
            >
              {generatingAI ? <><RefreshCw className="w-3 h-3 animate-spin" /> Upgrading...</> : "⚡ AI Upgrade"}
            </button>
          </div>

          <Textarea
            className="text-sm h-16 resize-none"
            placeholder="Manager note (optional)..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <Button size="sm" className="w-full bg-black text-white" disabled={saving} onClick={handleSave}>
            {saving ? "Saving..." : "Save Review"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AttackPlanBoard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [dateFilter, setDateFilter] = useState(null);

  const dealershipId = user?.dealership_id;
  const { members } = useTeamMembers();

  const { data: submissions = [] } = useQuery({
    queryKey: ["attackPlanSubmissions", dealershipId],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 100);
      return all.filter((s) => s.dealership_id === dealershipId);
    },
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["attackPlanReviews", dateFilter, dealershipId],
    queryFn: async () => {
      const all = await base44.entities.AttackPlanReview.list("-created_date", 200);
      return all.filter((r) => r.dealership_id === dealershipId);
    },
    enabled: !!dealershipId,
  });

  const reviewMap = {};
  for (const r of reviews) {
    reviewMap[r.checkout_id] = r;
  }

  // Keep a meaningful review window. Seven days was hiding real, still-relevant
  // attack plans before managers had a chance to review them.
  const thirtyDaysAgo = localDateString(new Date(Date.now() - 29 * 86400000));
  const planSubmissions = submissions.filter((s) => (s.tomorrowAttackPlan || "").trim());
  const scopedSubmissions = dateFilter
    ? planSubmissions.filter((s) => s.date === dateFilter)
    : planSubmissions.filter((s) => s.date >= thirtyDaysAgo);

  const handleReview = async ({ submission, note, status, aiPlan }) => {
    const existing = reviewMap[submission.id];
    // user_id is authoritative; exact TeamMember match is the only legacy fallback.
    const member = members.find((m) => m.full_name === submission.salesperson);
    const targetUserId = submission.user_id || member?.user_id || null;
    const payload = {
      dealership_id: dealershipId,
      user_id: targetUserId,
      team_member_name: submission.salesperson,
      checkout_id: submission.id,
      manager_user_id: user.id,
      review_status: status,
      manager_note: note,
      ai_improved_plan: aiPlan,
    };
    if (existing) {
      await base44.entities.AttackPlanReview.update(existing.id, payload);
    } else {
      await base44.entities.AttackPlanReview.create(payload);
    }
    void trackUsage(user, "attack_plan_reviewed", { checkout_id: submission.id, rep_user_id: targetUserId, status });
    queryClient.invalidateQueries({ queryKey: ["attackPlanReviews"] });
  };

  if (user?.role !== "admin") return <Navigate to="/" replace />;

  const withPlans = scopedSubmissions;
  const pending = withPlans.filter((s) => !reviewMap[s.id]);
  const reviewed = withPlans.filter((s) => !!reviewMap[s.id]);

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Target className="w-8 h-8 text-yellow-400" />
            <div>
              <h1 className="text-2xl font-black">Attack Plan Board</h1>
              <p className="text-slate-300 text-sm">Review tomorrow's plans. Default view keeps 30 days visible so plans don't disappear before review.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFilter || ""}
              onChange={(e) => setDateFilter(e.target.value || null)}
              className="bg-white/10 border border-white/20 text-white rounded-lg px-3 py-2 text-sm"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter(null)}
                className="text-xs text-slate-300 underline hover:text-white"
              >
                Last 30 days
              </button>
            )}
          </div>
        </div>
        <div className="mt-4 flex gap-4">
          <div className="text-center">
            <div className="text-2xl font-black text-amber-400">{pending.length}</div>
            <div className="text-xs text-slate-400">Pending Review</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-black text-green-400">{reviewed.length}</div>
            <div className="text-xs text-slate-400">Reviewed</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-black text-red-400">
              {withPlans.filter((s) => s.managerHelpNeeded).length}
            </div>
            <div className="text-xs text-slate-400">Need Help</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-black text-slate-300">{withPlans.length}</div>
            <div className="text-xs text-slate-400">Total Plans</div>
          </div>
        </div>
      </div>

      {withPlans.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <Target className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="font-semibold">{dateFilter ? "No attack plans submitted on this date." : "No attack plans submitted in the last 30 days."}</p>
        </div>
      ) : (
        <>
          {pending.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span className="text-sm font-bold text-slate-700">Needs Review ({pending.length})</span>
              </div>
              {pending.map((s) => (
                <AttackPlanCard key={s.id} submission={s} review={reviewMap[s.id]} onReview={handleReview} />
              ))}
            </div>
          )}
          {reviewed.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span className="text-sm font-bold text-slate-500">Reviewed ({reviewed.length})</span>
              </div>
              {reviewed.map((s) => (
                <AttackPlanCard key={s.id} submission={s} review={reviewMap[s.id]} onReview={handleReview} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}