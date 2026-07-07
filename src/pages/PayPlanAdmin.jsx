import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Save, Calculator } from "lucide-react";
import { DEFAULT_PAY_PLAN, DEFAULT_TIERS, calcTotalCommission } from "@/lib/commissionCalc";
import PayPlanEditor from "@/components/commissions/PayPlanEditor";
import { Navigate } from "react-router-dom";

const fmt = (n) => `$${n.toLocaleString()}`;

function normalizeConfig(existing) {
  const base = existing || DEFAULT_PAY_PLAN;
  return {
    base_salary: base.base_salary ?? DEFAULT_PAY_PLAN.base_salary,
    tiers_new: (base.tiers_new || base.tiers || DEFAULT_TIERS).map((t) => ({ ...t })),
    tiers_used: (base.tiers_used || base.tiers || DEFAULT_TIERS).map((t) => ({ ...t })),
    service_drive_bonus: base.service_drive_bonus ?? DEFAULT_PAY_PLAN.service_drive_bonus,
    buy_in_bonus: base.buy_in_bonus ?? DEFAULT_PAY_PLAN.buy_in_bonus,
    retroactive: base.retroactive !== false,
  };
}

export default function PayPlanAdmin() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const dealershipId = user?.dealership_id;

  const { data: existingConfig } = useQuery({
    queryKey: ["payPlanConfig", dealershipId],
    queryFn: async () => {
      const rows = await base44.entities.PayPlanConfig.filter({ dealership_id: dealershipId });
      return rows[0] || null;
    },
    enabled: !!dealershipId,
  });

  const [config, setConfig] = useState(null);
  const [saving, setSaving] = useState(false);
  const [previewNew, setPreviewNew] = useState(12);
  const [previewUsed, setPreviewUsed] = useState(6);

  useEffect(() => {
    if (existingConfig !== undefined && config === null) {
      setConfig(normalizeConfig(existingConfig));
    }
  }, [existingConfig]);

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
      queryClient.invalidateQueries({ queryKey: ["payPlanConfig"] });
    } finally {
      setSaving(false);
    }
  };

  const preview = config
    ? calcTotalCommission({ newUnits: previewNew, usedUnits: previewUsed, serviceDriveSales: 0, buyIns: 0, boardBonus: 0, config })
    : null;

  if (user?.role !== "admin") return <Navigate to="/" replace />;
  if (!config) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-7 h-7 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div
        className="relative text-white rounded-2xl p-6 shadow-xl overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0f0f1a 0%, #1a0533 40%, #0c1a2e 100%)",
          boxShadow: "0 0 60px rgba(6,182,212,0.15), 0 8px 32px rgba(0,0,0,0.4)",
        }}
      >
        <div className="absolute top-0 left-0 w-64 h-64 rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 70%)", transform: "translate(-40%, -40%)" }} />
        <div className="relative">
          <h1 className="text-2xl font-black tracking-tight">⚙️ Pay Plan Admin</h1>
          <p className="text-slate-400 text-sm mt-0.5">Adjust commission tiers and bonuses — changes apply instantly to all calculations.</p>
        </div>
      </div>

      {/* Editor */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Commission Structure</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <PayPlanEditor config={config} onChange={setConfig} />
          <Button className="w-full bg-black text-white gap-2" onClick={handleSave} disabled={saving}>
            <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save Pay Plan"}
          </Button>
        </CardContent>
      </Card>

      {/* Live preview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calculator className="w-4 h-4" /> Live Preview
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase">New Units</label>
              <input
                type="number"
                className="border rounded-lg px-3 py-2 text-sm w-full mt-1"
                value={previewNew}
                onChange={(e) => setPreviewNew(Number(e.target.value) || 0)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase">Used Units</label>
              <input
                type="number"
                className="border rounded-lg px-3 py-2 text-sm w-full mt-1"
                value={previewUsed}
                onChange={(e) => setPreviewUsed(Number(e.target.value) || 0)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1 text-sm text-slate-600 bg-slate-50 rounded-lg p-4">
            <span>Base salary</span><span className="text-right font-semibold">{fmt(preview.salary)}</span>
            {preview.newUnitBonus > 0 && <><span>New units ({previewNew} × ${preview.newRate})</span><span className="text-right font-semibold text-green-700">+{fmt(preview.newUnitBonus)}</span></>}
            {preview.usedUnitBonus > 0 && <><span>Used units ({previewUsed} × ${preview.usedRate})</span><span className="text-right font-semibold text-green-700">+{fmt(preview.usedUnitBonus)}</span></>}
            <div className="col-span-2 border-t border-slate-200 my-1" />
            <span className="font-bold">Total commission</span><span className="text-right font-black text-green-700 text-lg">{fmt(preview.total)}</span>
          </div>
          <p className="text-xs text-slate-400">Preview reflects the current unsaved values above. Save to apply to all reps.</p>
        </CardContent>
      </Card>
    </div>
  );
}