import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Store, ArrowLeft } from "lucide-react";

/**
 * Code-gated dealership creation for new managers. Calls the createDealership
 * backend function, which validates the signup code, creates the dealership,
 * seeds default settings + pay plan + the manager's roster row, and promotes
 * the user to admin.
 */
export default function DealershipSignup({ user, onComplete, onBack }) {
  const [form, setForm] = useState({
    name: "",
    brand: "",
    city: "",
    province: "",
    managerName: user?.full_name || "",
    signupCode: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError("Dealership name is required."); return; }
    if (!form.signupCode.trim()) { setError("Signup code is required."); return; }
    setLoading(true);
    setError("");
    try {
      const res = await base44.functions.invoke("createDealership", form);
      const data = res?.data || res;
      if (data?.success && data?.dealership) {
        onComplete(data.dealership, data.user);
      } else {
        setError(data?.error || "Failed to create dealership");
      }
    } catch (e) {
      setError(e?.message || "Failed to create dealership");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-3">
          <button onClick={onBack} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mx-auto">
              <Store className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-black">Start Your Dealership</h1>
            <p className="text-slate-500 text-sm">
              Create your private workspace. Your staff and data will be isolated from other dealers.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>
        )}

        <div className="space-y-4 bg-white p-6 rounded-2xl border border-slate-200">
          <div>
            <Label>Your Name *</Label>
            <Input className="mt-1" placeholder="e.g. Jordan Smith" value={form.managerName} onChange={set("managerName")} />
          </div>
          <div>
            <Label>Dealership Name *</Label>
            <Input className="mt-1" placeholder="e.g. Honda Red Deer" value={form.name} onChange={set("name")} />
          </div>
          <div>
            <Label>Brand / Make</Label>
            <Input className="mt-1" placeholder="e.g. Honda" value={form.brand} onChange={set("brand")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>City</Label>
              <Input className="mt-1" placeholder="Red Deer" value={form.city} onChange={set("city")} />
            </div>
            <div>
              <Label>Province</Label>
              <Input className="mt-1" placeholder="AB" value={form.province} onChange={set("province")} />
            </div>
          </div>
          <div>
            <Label>Signup Code *</Label>
            <Input className="mt-1" placeholder="Enter the code from the app owner" value={form.signupCode} onChange={set("signupCode")} />
          </div>
          <Button className="w-full py-6 text-base font-bold" onClick={handleSubmit} disabled={loading}>
            {loading ? "Creating..." : "Create My Dealership"}
          </Button>
        </div>
      </div>
    </div>
  );
}