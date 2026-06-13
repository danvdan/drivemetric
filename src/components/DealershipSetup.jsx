import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2 } from "lucide-react";

export default function DealershipSetup({ user, onComplete }) {
  const [form, setForm] = useState({ name: "", brand: "", city: "", province: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!form.name) return;
    setLoading(true);
    try {
      const dealership = await base44.entities.Dealership.create({
        ...form,
        ownerUserId: user.id,
      });
      await base44.auth.updateMe({ dealership_id: dealership.id });
      onComplete(dealership);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-white flex items-center justify-center p-6 z-50">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mx-auto">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-black">Set Up Your Dealership</h1>
          <p className="text-slate-500 text-sm">This creates your private workspace. Your staff and data will be isolated from other dealers.</p>
        </div>

        <div className="space-y-4">
          <div>
            <Label>Dealership Name *</Label>
            <Input className="mt-1" placeholder="e.g. Honda Red Deer" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div>
            <Label>Brand / Make</Label>
            <Input className="mt-1" placeholder="e.g. Honda" value={form.brand} onChange={e => setForm(f => ({ ...f, brand: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>City</Label>
              <Input className="mt-1" placeholder="Red Deer" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
            </div>
            <div>
              <Label>Province</Label>
              <Input className="mt-1" placeholder="AB" value={form.province} onChange={e => setForm(f => ({ ...f, province: e.target.value }))} />
            </div>
          </div>
        </div>

        <Button className="w-full py-6 text-base font-bold" onClick={handleSubmit} disabled={loading || !form.name}>
          {loading ? "Creating..." : "Create My Dealership"}
        </Button>
      </div>
    </div>
  );
}