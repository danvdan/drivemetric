import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const SALESPEOPLE = ["CJ", "Ryan", "Kamal", "Mike", "Ghanim", "Emily", "Arkadii", "Keara", "Braiden"];

export default function PayPlanSettings({ payPlans, onRefresh }) {
  const [editing, setEditing] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const initial = {};
    SALESPEOPLE.forEach((name) => {
      const plan = payPlans.find((p) => p.salesperson === name);
      initial[name] = { monthlyGoal: plan?.monthlyGoal || "", boardBonus: plan?.boardBonus || "", id: plan?.id };
    });
    setEditing(initial);
  }, [payPlans]);

  const set = (name, field, value) => {
    setEditing((prev) => ({ ...prev, [name]: { ...prev[name], [field]: value } }));
  };

  const handleSave = async () => {
    setSaving(true);
    for (const name of SALESPEOPLE) {
      const data = { salesperson: name, monthlyGoal: Number(editing[name]?.monthlyGoal) || 0, boardBonus: Number(editing[name]?.boardBonus) || 0 };
      const existing = editing[name]?.id;
      if (existing) {
        await base44.entities.SalespersonPayPlan.update(existing, data);
      } else {
        await base44.entities.SalespersonPayPlan.create(data);
      }
    }
    setSaving(false);
    onRefresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Pay Plan Settings</CardTitle>
        <p className="text-xs text-slate-400">Set each rep's monthly unit goal and board bonus for this month.</p>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-slate-500 uppercase px-2 mb-1">
          <span>Rep</span><span>Monthly Goal</span><span>Board Bonus</span>
        </div>
        {SALESPEOPLE.map((name) => (
          <div key={name} className="grid grid-cols-3 gap-2 items-center">
            <span className="text-sm font-bold">{name}</span>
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
        <Button className="w-full bg-black text-white mt-3" onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save Pay Plans"}
        </Button>
      </CardContent>
    </Card>
  );
}