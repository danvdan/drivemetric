import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Settings } from "lucide-react";

export default function DealershipSettingsModal({ dealershipId, onClose }) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [existingId, setExistingId] = useState(null);
  const [form, setForm] = useState({
    default_daily_call_goal: 20,
    default_daily_appointment_goal: 3,
    default_daily_test_drive_goal: 2,
    default_minimum_daily_score: 60,
    default_monthly_sales_goal: 12,
    checkout_due_time: "18:00",
    reminder_time: "17:00",
    escalation_time: "18:30",
    sales_day_start: "09:00",
    sales_day_end: "18:00",
  });

  const { data: settingsRows = [] } = useQuery({
    queryKey: ["dealershipSettings", dealershipId],
    queryFn: () => base44.entities.DealershipSettings.filter({ dealership_id: dealershipId }),
    enabled: !!dealershipId,
  });

  useEffect(() => {
    if (settingsRows.length > 0) {
      const s = settingsRows[0];
      setExistingId(s.id);
      setForm({
        default_daily_call_goal: s.default_daily_call_goal ?? 20,
        default_daily_appointment_goal: s.default_daily_appointment_goal ?? 3,
        default_daily_test_drive_goal: s.default_daily_test_drive_goal ?? 2,
        default_minimum_daily_score: s.default_minimum_daily_score ?? 60,
        default_monthly_sales_goal: s.default_monthly_sales_goal ?? 12,
        checkout_due_time: s.checkout_due_time || "18:00",
        reminder_time: s.reminder_time || "17:00",
        escalation_time: s.escalation_time || "18:30",
        sales_day_start: s.sales_day_start || "09:00",
        sales_day_end: s.sales_day_end || "18:00",
      });
    }
  }, [settingsRows]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      ...form,
      dealership_id: dealershipId,
      default_daily_call_goal: Number(form.default_daily_call_goal),
      default_daily_appointment_goal: Number(form.default_daily_appointment_goal),
      default_daily_test_drive_goal: Number(form.default_daily_test_drive_goal),
      default_minimum_daily_score: Number(form.default_minimum_daily_score),
      default_monthly_sales_goal: Number(form.default_monthly_sales_goal),
    };
    if (existingId) {
      await base44.entities.DealershipSettings.update(existingId, payload);
    } else {
      await base44.entities.DealershipSettings.create(payload);
    }
    queryClient.invalidateQueries({ queryKey: ["dealershipSettings"] });
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60" onClick={onClose}>
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            <h2 className="text-lg font-black">Dealership Standards</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Default Daily Goals</div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Calls</Label>
                <Input type="number" className="mt-1" value={form.default_daily_call_goal} onChange={(e) => set("default_daily_call_goal", e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Appointments</Label>
                <Input type="number" className="mt-1" value={form.default_daily_appointment_goal} onChange={(e) => set("default_daily_appointment_goal", e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Test Drives</Label>
                <Input type="number" className="mt-1" value={form.default_daily_test_drive_goal} onChange={(e) => set("default_daily_test_drive_goal", e.target.value)} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Min. Daily Score</Label>
              <Input type="number" className="mt-1" value={form.default_minimum_daily_score} onChange={(e) => set("default_minimum_daily_score", e.target.value)} />
            </div>
            <div>
              <Label>Monthly Sales Goal</Label>
              <Input type="number" className="mt-1" value={form.default_monthly_sales_goal} onChange={(e) => set("default_monthly_sales_goal", e.target.value)} />
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Sales Day Hours</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Day Start</Label>
                <Input type="time" className="mt-1" value={form.sales_day_start} onChange={(e) => set("sales_day_start", e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Day End</Label>
                <Input type="time" className="mt-1" value={form.sales_day_end} onChange={(e) => set("sales_day_end", e.target.value)} />
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Used for time-aware live coaching.</p>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Reminder Times</div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Checkout Due</Label>
                <Input type="time" className="mt-1" value={form.checkout_due_time} onChange={(e) => set("checkout_due_time", e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">First Reminder</Label>
                <Input type="time" className="mt-1" value={form.reminder_time} onChange={(e) => set("reminder_time", e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Escalation</Label>
                <Input type="time" className="mt-1" value={form.escalation_time} onChange={(e) => set("escalation_time", e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t px-6 py-4">
          <Button className="w-full bg-black text-white" disabled={saving} onClick={handleSave}>
            {saving ? "Saving..." : "Save Standards"}
          </Button>
        </div>
      </div>
    </div>
  );
}