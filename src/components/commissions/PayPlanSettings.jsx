import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sliders } from "lucide-react";
import PayPlanConfigModal from "@/components/commissions/PayPlanConfigModal";

export default function PayPlanSettings({ payPlans, onRefresh, teamMembers, dealershipId, payPlanConfig }) {
  const [editing, setEditing] = useState({});
  const [saving, setSaving] = useState(false);
  const [showConfig, setShowConfig] = useState(false);

  const reps = (teamMembers || [])
    .filter((m) => m.role === "Sales Rep" || !m.role)
    .map((m) => m.full_name);

  useEffect(() => {
    const initial = {};
    reps.forEach((name) => {
      const plan = payPlans.find((p) => p.salesperson === name);
      initial[name] = {
        monthlyGoal: plan?.monthlyGoal || "",
        boardBonus: plan?.boardBonus || "",
        id: plan?.id,
      };
    });
    setEditing(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payPlans, teamMembers]);

  const set = (name, field, value) => {
    setEditing((prev) => ({ ...prev, [name]: { ...prev[name], [field]: value } }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const name of reps) {
        const data = {
          salesperson: name,
          dealership_id: dealershipId,
          monthlyGoal: Number(editing[name]?.monthlyGoal) || 0,
          boardBonus: Number(editing[name]?.boardBonus) || 0,
        };
        const existing = editing[name]?.id;
        if (existing) {
          await base44.entities.SalespersonPayPlan.update(existing, data);
        } else {
          await base44.entities.SalespersonPayPlan.create(data);
        }
      }
      onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Pay Plan Settings</CardTitle>
              <p className="text-xs text-slate-400">Set each rep's monthly unit goal and board bonus.</p>
            </div>
            <Button variant="outline" size="sm" className="gap-1 flex-shrink-0" onClick={() => setShowConfig(true)}>
              <Sliders className="w-3.5 h-3.5" /> Structure
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-slate-500 uppercase px-2 mb-1">
            <span>Rep</span>
            <span>Monthly Goal</span>
            <span>Board Bonus</span>
          </div>
          {reps.map((name) => (
            <div key={name} className="grid grid-cols-3 gap-2 items-center">
              <span className="text-sm font-bold truncate">{name}</span>
              <input
                type="number"
                placeholder="e.g. 12"
                className="border rounded-lg px-3 py-1.5 text-sm"
                value={editing[name]?.monthlyGoal || ""}
                onChange={(e) => set(name, "monthlyGoal", e.target.value)}
              />
              <input
                type="number"
                placeholder="e.g. 500"
                className="border rounded-lg px-3 py-1.5 text-sm"
                value={editing[name]?.boardBonus || ""}
                onChange={(e) => set(name, "boardBonus", e.target.value)}
              />
            </div>
          ))}
          {reps.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-4">No sales reps found. Add team members first.</p>
          )}
          <Button className="w-full bg-black text-white mt-3" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Pay Plans"}
          </Button>
        </CardContent>
      </Card>

      {showConfig && (
        <PayPlanConfigModal
          existingConfig={payPlanConfig}
          dealershipId={dealershipId}
          onClose={() => setShowConfig(false)}
          onSaved={() => {
            setShowConfig(false);
            onRefresh();
          }}
        />
      )}
    </>
  );
}