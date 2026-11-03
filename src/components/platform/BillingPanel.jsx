import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Ban, RotateCcw, Pencil } from "lucide-react";

const STATUS_STYLE = {
  active: "text-emerald-600",
  past_due: "text-amber-600",
  canceled: "text-slate-400",
  trialing: "text-blue-600",
  incomplete: "text-red-600",
};

export default function BillingPanel() {
  const [subs, setSubs] = useState([]);
  const [prices, setPrices] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [editPrice, setEditPrice] = useState(null);
  const [newAmount, setNewAmount] = useState("");
  const [billingEnabled, setBillingEnabled] = useState(false);
  const [platformConfigId, setPlatformConfigId] = useState(null);
  const [pilotDealershipNames, setPilotDealershipNames] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const [s, p, configs, dealerships] = await Promise.all([
        base44.functions.invoke("manageBilling", { action: "list_subscriptions" }),
        base44.functions.invoke("manageBilling", { action: "list_prices" }),
        base44.entities.PlatformConfig.list("-updated_date", 5),
        base44.entities.Dealership.list("-created_date", 100),
      ]);
      setSubs((s?.data || s)?.subscriptions || []);
      setPrices(p?.data || p);
      const config = configs?.[0] || null;
      setPlatformConfigId(config?.id || null);
      setBillingEnabled(config?.billing_enabled === true);
      const pilotIds = Array.isArray(config?.pilot_dealership_ids) ? config.pilot_dealership_ids : [];
      setPilotDealershipNames(
        (dealerships || [])
          .filter((d) => pilotIds.includes(d.id))
          .map((d) => d.name)
      );
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (action, payload, label) => {
    setBusy(label);
    try {
      const res = await base44.functions.invoke("manageBilling", { action, ...payload });
      const d = res?.data || res;
      if (d?.error) throw new Error(d.error);
      await load();
    } catch (e) {
      alert(e?.message || "Failed");
    } finally {
      setBusy("");
    }
  };

  const toggleBilling = async () => {
    if (!platformConfigId || busy) return;
    const next = !billingEnabled;
    setBusy("billing");
    try {
      await base44.entities.PlatformConfig.update(platformConfigId, { billing_enabled: next });
      setBillingEnabled(next);
    } catch (e) {
      alert(e?.message || "Could not update billing mode");
    } finally {
      setBusy("");
    }
  };

  const savePrice = async () => {
    const amount = Number(newAmount);
    if (!amount || amount < 1) return;
    setBusy("price");
    try {
      const res = await base44.functions.invoke("manageBilling", {
        action: "update_price",
        plan: editPrice.plan,
        amount,
      });
      const d = res?.data || res;
      if (d?.error) throw new Error(d.error);
      setEditPrice(null);
      setNewAmount("");
      await load();
    } catch (e) {
      alert(e?.message || "Failed");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold dark:text-white">Billing & pricing</h2>

      <Card className="p-4 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="font-bold dark:text-white">Paid onboarding</div>
          <div className="text-sm text-slate-500 mt-0.5">
            {billingEnabled
              ? "ON — unmatched new users can choose a plan and enter Stripe checkout."
              : "OFF — unmatched users are told to contact their manager. No card prompt is shown."}
          </div>
        </div>
        <Button
          variant={billingEnabled ? "destructive" : "default"}
          onClick={toggleBilling}
          disabled={!platformConfigId || busy === "billing"}
        >
          {busy === "billing" ? <Loader2 className="w-4 h-4 animate-spin" /> : billingEnabled ? "Pause paid onboarding" : "Enable paid onboarding"}
        </Button>
      </Card>

      <Card className="p-4">
        <div className="font-bold dark:text-white">Free pilot / test dealership</div>
        <div className="text-sm text-slate-500 mt-1">
          {pilotDealershipNames.length
            ? `${pilotDealershipNames.join(", ")} — full access, no card or subscription required.`
            : "No dealership is currently marked as a free pilot."}
        </div>
        <p className="text-xs text-slate-400 mt-2">
          New standalone salespeople and new dealerships outside the pilot must subscribe. Reps joining a subscribed dealership are covered by that dealership's plan.
        </p>
      </Card>

      <div className="grid sm:grid-cols-2 gap-3">
        {prices &&
          ["dealer", "individual"].map((plan) => {
            const p = prices[plan];
            return (
              <Card key={plan} className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold dark:text-white capitalize">{plan} plan</div>
                    <div className="text-2xl font-black mt-1 dark:text-white">
                      ${p?.amount || 0}
                      <span className="text-sm font-normal text-slate-400">/mo</span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditPrice({ plan, amount: p?.amount });
                      setNewAmount(String(p?.amount || ""));
                    }}
                  >
                    <Pencil className="w-4 h-4" /> Edit
                  </Button>
                </div>
              </Card>
            );
          })}
      </div>

      {editPrice && (
        <Card className="p-4 space-y-3">
          <div className="font-bold dark:text-white capitalize">Set {editPrice.plan} price</div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <Label>New monthly price (USD)</Label>
              <Input
                className="mt-1"
                type="number"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
              />
            </div>
            <Button onClick={savePrice} disabled={busy === "price"}>
              {busy === "price" ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
            </Button>
            <Button variant="ghost" onClick={() => setEditPrice(null)}>Cancel</Button>
          </div>
          <p className="text-xs text-slate-400">
            Creates a new Stripe price and archives the old one. New subscribers pay the new amount immediately.
          </p>
        </Card>
      )}

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 font-bold dark:text-white text-sm border-b dark:border-slate-800">
          Subscriptions
        </div>
        <div className="divide-y dark:divide-slate-800">
          {subs.map((s) => (
            <div key={s.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm dark:text-white truncate">{s.user || "—"}</div>
                <div className="text-xs text-slate-400">
                  {s.plan}
                  {s.current_period_end ? ` · ${s.status === "trialing" ? "trial ends" : "period ends"} ${s.current_period_end.split("T")[0]}` : ""}
                </div>
              </div>
              <span className={`text-xs font-bold ${STATUS_STYLE[s.status] || "text-slate-400"}`}>{s.status}</span>
              {s.status === "active" && (
                <Button
                  variant="ghost"
                  size="icon"
                  title="Refund latest invoice"
                  onClick={() => act("refund", { stripe_subscription_id: s.stripe_subscription_id }, "refund")}
                  disabled={!!busy}
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
              )}
              {(s.status === "active" || s.status === "trialing") && (
                <Button
                  variant="ghost"
                  size="icon"
                  title={s.status === "trialing" ? "Cancel trial" : "Cancel subscription"}
                  onClick={() => act("cancel", { stripe_subscription_id: s.stripe_subscription_id }, "cancel")}
                  disabled={!!busy}
                >
                  <Ban className="w-4 h-4 text-destructive" />
                </Button>
              )}
            </div>
          ))}
          {!loading && !subs.length && (
            <div className="p-6 text-sm text-slate-400 text-center">No subscriptions yet.</div>
          )}
          {loading && (
            <div className="p-6 text-center">
              <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin mx-auto" />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}