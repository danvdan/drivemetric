import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, X } from "lucide-react";
import { DEFAULT_PAY_PLAN, DEFAULT_TIERS } from "@/lib/commissionCalc";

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
  const [tierTab, setTierTab] = useState("new");
  const configId = existingConfig?.id || null;

  const tiersKey = `tiers_${tierTab}`;
  const currentTiers = config[tiersKey];

  const updateTier = (idx, field, value) => {
    setConfig((prev) => ({
      ...prev,
      [tiersKey]: prev[tiersKey].map((t, i) =>
        i === idx ? { ...t, [field]: value === "" ? null : Number(value) } : t
      ),
    }));
  };

  const addTier = () => {
    const last = currentTiers[currentTiers.length - 1];
    const newMin = last ? (last.max != null ? last.max + 1 : last.min + 1) : 1;
    setConfig((prev) => ({ ...prev, [tiersKey]: [...prev[tiersKey], { min: newMin, max: null, rate: 0 }] }));
  };

  const removeTier = (idx) => {
    setConfig((prev) => ({ ...prev, [tiersKey]: prev[tiersKey].filter((_, i) => i !== idx) }));
  };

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
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-black">Pay Plan Structure</h2>
            <p className="text-xs text-slate-400">Set the commission tiers and bonuses for your dealership.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Base salary + per-deal bonuses */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase">Base Salary</label>
              <div className="flex items-center gap-1 mt-1">
                <span className="text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  className="border rounded-lg px-3 py-2 text-sm w-full"
                  value={config.base_salary ?? 0}
                  onChange={(e) => setConfig((prev) => ({ ...prev, base_salary: Number(e.target.value) || 0 }))}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase">Svc Drive</label>
              <div className="flex items-center gap-1 mt-1">
                <span className="text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  className="border rounded-lg px-3 py-2 text-sm w-full"
                  value={config.service_drive_bonus ?? 0}
                  onChange={(e) => setConfig((prev) => ({ ...prev, service_drive_bonus: Number(e.target.value) || 0 }))}
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase">Buy-In</label>
              <div className="flex items-center gap-1 mt-1">
                <span className="text-slate-400 text-sm">$</span>
                <input
                  type="number"
                  className="border rounded-lg px-3 py-2 text-sm w-full"
                  value={config.buy_in_bonus ?? 0}
                  onChange={(e) => setConfig((prev) => ({ ...prev, buy_in_bonus: Number(e.target.value) || 0 }))}
                />
              </div>
            </div>
          </div>

          {/* Retroactive toggle */}
          <div className="flex items-center justify-between bg-slate-50 rounded-lg px-4 py-3 gap-3">
            <div>
              <span className="text-sm font-semibold">Retroactive tiers</span>
              <p className="text-xs text-slate-400 mt-0.5">
                ON: the rate for the tier reached applies to ALL units. OFF: each tier rate applies only to units in that band.
              </p>
            </div>
            <button
              className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ${
                config.retroactive ? "bg-green-500" : "bg-slate-300"
              }`}
              onClick={() => setConfig((prev) => ({ ...prev, retroactive: !prev.retroactive }))}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                  config.retroactive ? "translate-x-6" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          {/* Tiers with New/Used tabs */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
                <button
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                    tierTab === "new" ? "bg-white shadow text-slate-900" : "text-slate-500"
                  }`}
                  onClick={() => setTierTab("new")}
                >
                  New Vehicles
                </button>
                <button
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                    tierTab === "used" ? "bg-white shadow text-slate-900" : "text-slate-500"
                  }`}
                  onClick={() => setTierTab("used")}
                >
                  Used Vehicles
                </button>
              </div>
              <Button variant="outline" size="sm" className="gap-1" onClick={addTier}>
                <Plus className="w-3 h-3" /> Add Tier
              </Button>
            </div>
            <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 text-xs font-semibold text-slate-400 uppercase px-2 mb-1">
              <span>Min Units</span>
              <span>Max Units</span>
              <span>Rate / Unit</span>
              <span />
            </div>
            <div className="space-y-2">
              {currentTiers.map((tier, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center">
                  <input
                    type="number"
                    className="border rounded-lg px-3 py-1.5 text-sm"
                    value={tier.min ?? ""}
                    onChange={(e) => updateTier(idx, "min", e.target.value)}
                  />
                  <input
                    type="number"
                    placeholder="∞"
                    className="border rounded-lg px-3 py-1.5 text-sm"
                    value={tier.max ?? ""}
                    onChange={(e) => updateTier(idx, "max", e.target.value)}
                  />
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 text-sm">$</span>
                    <input
                      type="number"
                      className="border rounded-lg px-3 py-1.5 text-sm w-full"
                      value={tier.rate ?? 0}
                      onChange={(e) => updateTier(idx, "rate", e.target.value)}
                    />
                  </div>
                  <button
                    className="text-slate-300 hover:text-red-500 p-1 disabled:opacity-30 disabled:cursor-not-allowed"
                    onClick={() => removeTier(idx)}
                    disabled={currentTiers.length <= 1}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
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