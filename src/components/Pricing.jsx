import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Store, User, Loader2, Shield } from "lucide-react";\nimport { isAndroidPlayDistribution } from "@/lib/androidDistribution";

// PlatformConfig stores prices in whole dollars (not cents).
const fmt = (amount) => `$${Math.round(Number(amount || 0))}`;

/**
 * Self-serve paid onboarding. New users who weren't auto-linked to an existing
 * roster choose a plan and pay via Stripe. Dealer plan provisions a team
 * dealership (admin); Individual plan provisions a solo workspace (user).
 */
export default function Pricing({ user, existingWorkspace = false }) {
  const isPlayStore = isAndroidPlayDistribution();\n  const [plan, setPlan] = useState("dealer");
  const [form, setForm] = useState({
    name: "",
    brand: "",
    city: "",
    province: "",
    managerName: user?.full_name || "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dealerPrice, setDealerPrice] = useState(null);
  const [individualPrice, setIndividualPrice] = useState(null);
  const [pricingReady, setPricingReady] = useState(false);

  // Pull the live configured prices so the page matches what Stripe will charge.
  useEffect(() => {
    if (isPlayStore) return;
    (async () => {
      try {
        const res = await base44.functions.invoke("manageBilling", { action: "list_prices" });
        const d = res?.data || res;
        if (d?.dealer?.amount) setDealerPrice(fmt(d.dealer.amount));
        if (d?.individual?.amount) setIndividualPrice(fmt(d.individual.amount));
        setPricingReady(!!d?.dealer?.amount && !!d?.individual?.amount);
      } catch (_) {
        setError("Pricing is temporarily unavailable. Refresh before starting checkout.");
        setPricingReady(false);
      }
    })();
  }, [isPlayStore]);

  if (isPlayStore) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center space-y-5 shadow-sm">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
            <Shield className="w-6 h-6 text-slate-700" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900">Subscription required</h1>
            <p className="text-sm text-slate-500 mt-2">
              This Google Play version is for existing DriveMetric subscribers and invited dealership users. External checkout is not offered inside the Play app.
            </p>
          </div>
          <button
            onClick={() => base44.auth.logout()}
            className="text-sm font-bold underline text-slate-600 hover:text-slate-900"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleCheckout = async () => {
    setError("");
    if (!form.managerName.trim()) { setError("Your name is required."); return; }
    if (plan === "dealer" && !existingWorkspace && !form.name.trim()) { setError("Dealership name is required."); return; }

    // Checkout can't run inside the builder preview iframe
    if (window.self !== window.top) {
      setError("Checkout only works from the published app. Open the app in its own tab to subscribe.");
      return;
    }

    setLoading(true);
    try {
      const payload = plan === "dealer" ? { plan, ...form } : { plan, managerName: form.managerName };
      const res = await base44.functions.invoke("createCheckoutSession", payload);
      const data = res?.data || res;
      if (data?.url) {
        window.location.href = data.url;
      } else {
        setError(data?.error || "Could not start checkout.");
        setLoading(false);
      }
    } catch (e) {
      setError(e?.message || "Could not start checkout.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-black">{existingWorkspace ? "Subscription required" : "Choose your plan"}</h1>
          <p className="text-slate-500 text-sm">
            {existingWorkspace
              ? "This workspace is not part of the free pilot and needs an active subscription to continue."
              : "New accounts receive a 14-day free trial. Card required. Cancel anytime."}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <button
            onClick={() => setPlan("dealer")}
            className={`text-left p-5 rounded-2xl border-2 transition-all bg-white ${
              plan === "dealer" ? "border-black ring-2 ring-black/10" : "border-slate-200 hover:border-slate-400"
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-9 h-9 bg-black rounded-lg flex items-center justify-center">
                <Store className="w-5 h-5 text-white" />
              </div>
              <div className="font-bold text-lg">Dealership</div>
            </div>
            <div className="text-3xl font-black">
              {dealerPrice || "—"}
              <span className="text-base font-medium text-slate-400"> USD/mo</span>
            </div>
            <ul className="mt-3 space-y-1 text-sm text-slate-600">
              <li>• Unlimited sales reps</li>
              <li>• Team dashboard & coaching</li>
              <li>• Pay plans & commissions</li>
              <li>• Reminders & escalations</li>
            </ul>
          </button>

          <button
            onClick={() => setPlan("individual")}
            className={`text-left p-5 rounded-2xl border-2 transition-all bg-white ${
              plan === "individual" ? "border-black ring-2 ring-black/10" : "border-slate-200 hover:border-slate-400"
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-9 h-9 bg-slate-800 rounded-lg flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="font-bold text-lg">Individual</div>
            </div>
            <div className="text-3xl font-black">
              {individualPrice || "—"}
              <span className="text-base font-medium text-slate-400"> USD/mo</span>
            </div>
            <ul className="mt-3 space-y-1 text-sm text-slate-600">
              <li>• Track your own sales & stats</li>
              <li>• Daily checkout & scoring</li>
              <li>• AI coaching insights</li>
              <li>• No dealership required</li>
            </ul>
          </button>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
          <div>
            <Label>Your Name *</Label>
            <Input
              className="mt-1"
              placeholder="e.g. Jordan Smith"
              value={form.managerName}
              onChange={set("managerName")}
            />
          </div>
          {plan === "dealer" && (
            <>
              {!existingWorkspace && (
                <div>
                  <Label>Dealership Name *</Label>
                  <Input
                    className="mt-1"
                    placeholder="e.g. Honda Red Deer"
                    value={form.name}
                    onChange={set("name")}
                  />
                </div>
              )}
              <div>
                <Label>Brand / Make</Label>
                <Input
                  className="mt-1"
                  placeholder="e.g. Honda"
                  value={form.brand}
                  onChange={set("brand")}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>City</Label>
                  <Input
                    className="mt-1"
                    placeholder="Red Deer"
                    value={form.city}
                    onChange={set("city")}
                  />
                </div>
                <div>
                  <Label>Province</Label>
                  <Input
                    className="mt-1"
                    placeholder="AB"
                    value={form.province}
                    onChange={set("province")}
                  />
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>
          )}

          <Button className="w-full py-6 text-base font-bold" onClick={handleCheckout} disabled={loading || !pricingReady}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Opening secure checkout…
              </>
            ) : !pricingReady ? (
              "Loading live pricing…"
            ) : (
              `Continue to secure checkout · ${plan === "dealer" ? dealerPrice : individualPrice} USD/mo`
            )}
          </Button>
          <div className="flex items-start justify-center gap-1.5 text-xs text-slate-400 text-center">
            <Shield className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span>Stripe secure checkout. New accounts get 14 days free; card required. Returning subscriptions may bill immediately.</span>
          </div>
          <button
            onClick={() => base44.auth.logout()}
            className="block mx-auto text-xs text-slate-400 underline hover:text-slate-600"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}