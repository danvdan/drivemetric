import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { DEFAULT_PAY_PLAN, DEFAULT_TIERS } from "@/lib/commissionCalc";
import PayPlanEditor from "@/components/commissions/PayPlanEditor";

export default function PayPlanConfigModal({ existingConfig, dealershipId, onClose, onSaved }) {
  const [config, setConfig] = useState(() => {
    const base = existingConfig || DEFAULT_PAY_PLAN;
    return {
      base_salary: base.base_salary ?? DEFAULT_PAY_PLAN.base_salary,
      tiers_new: (base.tiers_new || base.tiers || DEFAULT_TIERS).map((t) => ({ ...t })),
      tiers_used: (base.tiers_used || base.tiers || DEFAULT_TIERS).map((t) => ({ ...t })),
      service_drive_bonus: base.service_drive_bonus ?? DEFAULT_PAY_PLAN.service_drive_bonus,
      buy_in_bonus: base.buy_in_bonus ?? DEFAULT_PAY_PLAN.buy_in_bonus,
      retroactive: base.retroactive !== false,
    };
  });
  const [saving, setSaving] = useState(false);
  const configId = existingConfig?.id || null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const normalizeTiers = (tiers) =>
        tiers.map((t) => ({
          min: Number(t.min) || 1,
          max: t.max === null || t.max === "" ? null : Number(t.max),
          rate: Number(t.rate) || 0,
        }));
      const data = {
        dealership_id: dealershipId,
        base_salary: Number(config.base_salary) || 0,
        service_drive_bonus: Number(config.service_drive_bonus) || 0,
        buy_in_bonus: Number(config.buy_in_bonus) || 0,
        retroactive: config.retroactive,
        tiers_new: normalizeTiers(config.tiers_new),
        tiers_used: normalizeTiers(config.tiers_used),
      };
      if (configId) {
        await base44.entities.PayPlanConfig.update(configId, data);
      } else {
        await base44.entities.PayPlanConfig.create(data);
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-black">Pay Plan Structure</h2>
            <p className="text-xs text-slate-400">Set the commission tiers and bonuses for your dealership.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          <PayPlanEditor config={config} onChange={setConfig} />
        </div>

        <div className="flex gap-2 p-5 border-t border-slate-100 sticky bottom-0 bg-white">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button className="flex-1 bg-black text-white" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Plan"}
          </Button>
        </div>
      </div>
    </div>
  );
}