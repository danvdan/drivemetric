import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Sparkles, RefreshCw, Phone, CalendarCheck, Target, Heart, MessageCircle, Pencil } from "lucide-react";
import { localDateString } from "@/lib/localDate";
import { trackUsage } from "@/lib/usageTracking";

export default function CoachNowModal({ repName, data, open, onClose, onSent }) {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => { setMessage(""); }, [repName, open]);

  if (!data) return null;

  const todayCalls = data.live?.calls ?? data.todaySub?.callsMade ?? 0;
  const todayAppts = data.live?.appts ?? data.todaySub?.appointmentsBooked ?? 0;
  const objection = data.recentObjections?.[0] || "";
  const linkedUserId = data.member?.user_id || null;
  const firstName = repName?.split(" ")[0] || "you";

  const templates = {
    encouragement: `Hey ${firstName} — you're putting in the work and it's showing. Keep the energy up today, the deals are coming. Let's finish strong.`,
    activity: `You're sitting at ${todayCalls} calls against your ${data.callGoal}-call target. I need ${Math.max(0, data.callGoal - todayCalls)} more before close. Get after it.`,
    appointment: `You've got activity (${todayCalls} calls) but only ${todayAppts} appointment(s) to show for it. Slow your calls down and ask for the visit every time. I want to see appts on the board.`,
    objection: objection
      ? `I saw your objection: "${objection}". That's a price conversation, not a no. Let's role-play the budget close — find me before your next customer.`
      : `If you hit a price objection today, don't quote numbers — ask what monthly payment works for them. Come find me if you get stuck.`,
    attackPlan: data.latestPlan
      ? `Your attack plan needs to be more specific. Give me the first three customers you're contacting tomorrow and what you're asking each one for.`
      : `I need an attack plan from you before you leave. First move, who you're calling, and what you're asking for. Make it specific.`,
    custom: "",
  };

  const actions = [
    { key: "encouragement", label: "Encourage", icon: Heart },
    { key: "activity", label: "Push Activity", icon: Phone },
    { key: "appointment", label: "Push Appts", icon: CalendarCheck },
    { key: "objection", label: "Coach Objection", icon: MessageCircle },
    { key: "attackPlan", label: "Review Plan", icon: Target },
    { key: "custom", label: "Custom", icon: Pencil },
  ];

  const handleDraft = async () => {
    setDrafting(true);
    try {
      const ctx = `Rep: ${repName}. Units MTD: ${data.monthUnits}/${data.goalMtd} (${data.pacePct ?? "—"}% pace). Today: ${todayCalls} calls, ${todayAppts} appts. Active days last 7: ${data.activeDays}. Avg score: ${data.avgScore}. Latest objection: ${objection || "none"}. Latest attack plan: ${data.latestPlan || "none"}. Current coaching commitment: ${data.activeCommitment?.commitment || "none"}. Coach's latest read: ${data.latestInsight?.coachingTip || "none"}.`;
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a car sales manager writing a direct, specific coaching message to a sales rep named ${firstName}. Use their real numbers. 2-4 sentences. Direct, no fluff, one clear ask.\n\n${ctx}`,
      });
      setMessage(res || "");
    } catch (e) {
      setMessage(`Hey ${firstName}, let's talk before end of day. I want to see your numbers move.`);
    }
    setDrafting(false);
  };

  const handleSend = async () => {
    if (!message.trim() || sending || !linkedUserId) return;
    setSending(true);
    try {
      await base44.entities.CoachingReply.create({
        dealership_id: user?.dealership_id,
        manager_user_id: user?.id,
        user_id: linkedUserId,
        team_member_name: repName,
        checkout_id: data.lastSub?.id || null,
        message: message.trim(),
        status: "sent",
        sent_date: localDateString(),
      });
      void trackUsage(user, "manager_coaching_sent", { rep_user_id: linkedUserId, rep: repName });
      onSent?.();
      onClose?.();
    } catch (e) {
      console.error("send failed", e);
    }
    setSending(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose?.()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-xl">🎯</span> Coach {firstName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Stat label="Units MTD" value={`${data.monthUnits}/${data.goalMtd}`} />
            <Stat label="Pace" value={`${data.pacePct ?? "—"}%`} />
            <Stat label="Calls Today" value={todayCalls} />
            <Stat label="Appts Today" value={todayAppts} />
            <Stat label="Active Days (7d)" value={data.activeDays} />
            <Stat label="Avg Score" value={data.avgScore || "—"} />
            <Stat label="Call Goal" value={data.callGoal} />
            <Stat label="Min Score" value={data.minScore} />
          </div>

          {data.lastSub && (
            <Section title="Latest Checkout">
              <p className="text-xs text-slate-500 mb-1">{data.lastSub.date} · {data.lastSub.status} · {data.lastSub.score ?? "—"}pts</p>
              {data.recentObjections?.length > 0 && (
                <p className="text-sm text-slate-700 select-text"><span className="font-bold">Objection:</span> {data.recentObjections[0]}</p>
              )}
            </Section>
          )}

          {data.latestInsight && (
            <Section title="AI Insight">
              <p className="text-sm text-slate-700 select-text">{data.latestInsight.coachingTip || data.latestInsight.headline}</p>
            </Section>
          )}

          {data.activeCommitment && (
            <Section title="Current Commitment">
              <p className="text-sm text-slate-700 select-text">{data.activeCommitment.commitment}</p>
            </Section>
          )}

          {data.latestPlan && (
            <Section title="Latest Attack Plan">
              <p className="text-sm text-slate-700 select-text">{data.latestPlan}</p>
            </Section>
          )}

          {data.managerFeedback && (
            <Section title="Your Previous Feedback">
              <p className="text-sm text-slate-600 italic select-text">{data.managerFeedback}</p>
            </Section>
          )}

          <div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">One-Click Coaching</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {actions.map(a => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.key}
                    onClick={() => setMessage(templates[a.key])}
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg px-3 py-2 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5" /> {a.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!linkedUserId && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
              This rep is not linked to a DriveMetric user account yet. You can review their data here, but coaching cannot be delivered until the account is linked.
            </div>
          )}

          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your coaching message…"
            className="min-h-[110px] resize-none text-sm"
          />

          <button
            onClick={handleDraft}
            disabled={drafting}
            className="w-full flex items-center justify-center gap-2 text-sm font-black text-yellow-700 bg-yellow-50 border-2 border-yellow-300 rounded-xl py-2.5 hover:bg-yellow-100 transition-colors disabled:opacity-50"
          >
            {drafting ? <><RefreshCw className="w-4 h-4 animate-spin" /> Drafting…</> : <><Sparkles className="w-4 h-4" /> AI Draft (from real data)</>}
          </button>

          <Button onClick={handleSend} disabled={sending || !message.trim() || !linkedUserId} className="w-full bg-black text-white hover:bg-slate-800 font-black">
            {sending ? <><RefreshCw className="w-4 h-4 animate-spin" /> Sending…</> : <><Send className="w-4 h-4" /> Send to {firstName}</>}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-2">
      <div className="text-sm font-black text-slate-900 leading-none">{value}</div>
      <div className="text-[10px] text-slate-400 uppercase tracking-wide mt-1">{label}</div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3 bg-white">
      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1">{title}</div>
      {children}
    </div>
  );
}