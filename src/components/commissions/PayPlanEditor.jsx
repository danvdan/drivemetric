import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

/**
 * Controlled pay plan editor — shared by the PayPlanConfigModal and the
 * PayPlanAdmin page. Parent owns `config` state; this component renders the
 * full editing UI (base salary, per-deal bonuses, retroactive toggle, and
 * New/Used tier tables) and calls `onChange` on every edit.
 */
export default function PayPlanEditor({ config, onChange }) {
  const [tierTab, setTierTab] = useState("new");
  const tiersKey = `tiers_${tierTab}`;
  const currentTiers = config[tiersKey] || [];

  const updateTier = (idx, field, value) => {
    onChange({
      ...config,
      [tiersKey]: currentTiers.map((t, i) =>
        i === idx ? { ...t, [field]: value === "" ? null : Number(value) } : t
      ),
    });
  };

  const addTier = () => {
    const last = currentTiers[currentTiers.length - 1];
    const newMin = last ? (last.max != null ? last.max + 1 : last.min + 1) : 1;
    onChange({ ...config, [tiersKey]: [...currentTiers, { min: newMin, max: null, rate: 0 }] });
  };

  const removeTier = (idx) => {
    onChange({ ...config, [tiersKey]: currentTiers.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-5">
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
              onChange={(e) => onChange({ ...config, base_salary: Number(e.target.value) || 0 })}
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
              onChange={(e) => onChange({ ...config, service_drive_bonus: Number(e.target.value) || 0 })}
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
              onChange={(e) => onChange({ ...config, buy_in_bonus: Number(e.target.value) || 0 })}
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
          onClick={() => onChange({ ...config, retroactive: !config.retroactive })}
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
  );
}