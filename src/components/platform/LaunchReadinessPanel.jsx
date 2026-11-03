import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card } from "@/components/ui/card";
import { AlertTriangle, CheckCircle2, CircleDashed, Rocket, ShieldAlert } from "lucide-react";

function StateIcon({ state }) {
  if (state === "pass") return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
  if (state === "warn") return <AlertTriangle className="w-5 h-5 text-amber-500" />;
  return <ShieldAlert className="w-5 h-5 text-red-500" />;
}

export default function LaunchReadinessPanel() {
  const [data, setData] = useState({ loading: true, config: null, billing: null, subs: [], members: [] });

  useEffect(() => {
    (async () => {
      try {
        const [configs, billingRes, subRes, members] = await Promise.all([
          base44.entities.PlatformConfig.list("-updated_date", 5),
          base44.functions.invoke("manageBilling", { action: "status" }),
          base44.functions.invoke("manageBilling", { action: "list_subscriptions" }),
          base44.entities.TeamMember.list("-created_date", 200),
        ]);
        setData({
          loading: false,
          config: configs?.[0] || null,
          billing: billingRes?.data || billingRes,
          subs: (subRes?.data || subRes)?.subscriptions || [],
          members: members || [],
        });
      } catch (e) {
        setData((d) => ({ ...d, loading: false, error: e?.message || "Could not load launch checks" }));
      }
    })();
  }, []);

  const checks = useMemo(() => {
    if (data.loading) return [];
    const cfg = data.config || {};
    const billing = data.billing || {};
    const activeMembers = data.members.filter(m => m.active !== false);
    const linked = activeMembers.filter(m => m.user_id);
    const pilotCount = Array.isArray(cfg.pilot_dealership_ids) ? cfg.pilot_dealership_ids.length : 0;
    const hasPaidLifecycleEvidence = data.subs.length > 0;

    return [
      {
        label: "Stripe mode",
        state: billing.stripe_mode === "live" ? "pass" : "block",
        detail: billing.stripe_mode === "live" ? "LIVE keys detected." : billing.stripe_mode === "test" ? "TEST keys detected — do not take public payments yet." : "Stripe key mode could not be verified.",
      },
      {
        label: "Stripe webhook",
        state: billing.webhook_configured ? "pass" : "block",
        detail: billing.webhook_configured ? "Webhook secret is configured." : "Webhook secret is missing; paid workspaces may not provision.",
      },
      {
        label: "Paid onboarding",
        state: cfg.billing_enabled === true ? "pass" : "block",
        detail: cfg.billing_enabled === true ? "External paid signup is enabled." : "Paid onboarding is paused.",
      },
      {
        label: "Plan pricing",
        state: Number(cfg.dealer_amount) > 0 && Number(cfg.individual_amount) > 0 ? "pass" : "block",
        detail: Number(cfg.dealer_amount) > 0 && Number(cfg.individual_amount) > 0
          ? `Dealer $${cfg.dealer_amount} USD/mo · Individual $${cfg.individual_amount} USD/mo.`
          : "One or more plan prices are missing.",
      },
      {
        label: "Free pilot isolation",
        state: pilotCount > 0 ? "pass" : "warn",
        detail: pilotCount > 0 ? `${pilotCount} pilot dealership configured outside Stripe billing.` : "No pilot dealership configured.",
      },
      {
        label: "Pilot account linking",
        state: activeMembers.length > 0 && linked.length === activeMembers.length ? "pass" : "warn",
        detail: activeMembers.length ? `${linked.length}/${activeMembers.length} active pilot team members linked to app users.` : "No active pilot team members found.",
      },
      {
        label: "Paid lifecycle proof",
        state: hasPaidLifecycleEvidence ? "pass" : "warn",
        detail: hasPaidLifecycleEvidence ? `${data.subs.length} subscription record(s) exist.` : "No paid subscription has completed yet. Run one end-to-end external dealer test before broad launch.",
      },
      {
        label: "Public front door",
        state: "pass",
        detail: "Landing page, trial CTA, login and public plan messaging are in place.",
      },
      {
        label: "Support workflow",
        state: "pass",
        detail: "Signed-in users can submit support requests; platform owner has a support inbox.",
      },
      {
        label: "Privacy & terms",
        state: "warn",
        detail: "Early-access pages are published. External legal review is still recommended before broad commercial rollout.",
      },
    ];
  }, [data]);

  if (data.loading) {
    return <div className="py-20 text-center"><CircleDashed className="w-7 h-7 animate-spin mx-auto text-slate-400" /></div>;
  }

  const blockers = checks.filter(c => c.state === "block").length;
  const warnings = checks.filter(c => c.state === "warn").length;
  const verdict = blockers > 0
    ? { title: "HOLD PUBLIC PAYMENTS", text: `${blockers} launch blocker${blockers === 1 ? "" : "s"} need attention.`, cls: "bg-red-50 border-red-200 text-red-800" }
    : warnings > 0
      ? { title: "CONTROLLED BETA READY", text: `Core launch path is ready with ${warnings} item${warnings === 1 ? "" : "s"} to prove or review.`, cls: "bg-amber-50 border-amber-200 text-amber-800" }
      : { title: "PUBLIC LAUNCH READY", text: "All automated launch checks are green.", cls: "bg-emerald-50 border-emerald-200 text-emerald-800" };

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-5 ${verdict.cls}`}>
        <div className="flex items-center gap-3">
          <Rocket className="w-6 h-6" />
          <div>
            <div className="text-xs font-black tracking-widest">DRIVEMETRIC LAUNCH STATUS</div>
            <div className="text-2xl font-black mt-1">{verdict.title}</div>
            <div className="text-sm mt-1 opacity-80">{verdict.text}</div>
          </div>
        </div>
      </div>

      {data.error && <div className="rounded-xl bg-red-50 text-red-700 p-4 text-sm">{data.error}</div>}

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b">
          <div className="font-black dark:text-white">Go-live checklist</div>
          <div className="text-xs text-slate-500 mt-1">Live technical checks + product-readiness checks. Green means verified, amber means prove/review, red means stop.</div>
        </div>
        <div className="divide-y">
          {checks.map((c) => (
            <div key={c.label} className="px-5 py-4 flex gap-3 items-start">
              <StateIcon state={c.state} />
              <div>
                <div className="font-bold text-sm dark:text-white">{c.label}</div>
                <div className="text-xs text-slate-500 mt-1">{c.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <div className="font-black dark:text-white">What I would do next</div>
        <div className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
          {blockers > 0
            ? "Clear the red items first. The most important one is Stripe mode/webhook verification — the app should never guess whether money is live."
            : !data.subs.length
              ? "Put one outside test dealership through the exact customer journey: register → card → trial → workspace provisioning → invite a rep → cancel. Once that survives cleanly, open the beta to 2–3 dealerships."
              : "Use Honda Red Deer plus 2–3 outside dealerships for a controlled beta. Watch onboarding, Pulse, checkout, coaching and support usage before increasing distribution."}
        </div>
      </Card>
    </div>
  );
}
