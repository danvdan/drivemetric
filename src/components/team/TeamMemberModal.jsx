import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function TeamMemberModal({ dealershipId, member, onClose, onSaved }) {
  const isEdit = !!member;
  const [form, setForm] = useState({
    full_name: member?.full_name || "",
    email: member?.email || "",
    role: member?.role || "Sales Rep",
    active: member?.active !== false,
    daily_call_goal: member?.daily_call_goal || "",
    daily_appointment_goal: member?.daily_appointment_goal || "",
    daily_test_drive_goal: member?.daily_test_drive_goal || "",
    monthly_sales_goal: member?.monthly_sales_goal || "",
    minimum_daily_score: member?.minimum_daily_score || "",
    day_off_default: member?.day_off_default || [],
    avatar_initials: member?.avatar_initials || "",
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleDay = (day) => {
    const days = form.day_off_default.includes(day)
      ? form.day_off_default.filter((d) => d !== day)
      : [...form.day_off_default, day];
    set("day_off_default", days);
  };

  const handleSave = async () => {
    if (!form.full_name || !form.email) return;
    setSaving(true);
    const payload = {
      ...form,
      dealership_id: dealershipId,
      daily_call_goal: Number(form.daily_call_goal) || null,
      daily_appointment_goal: Number(form.daily_appointment_goal) || null,
      daily_test_drive_goal: Number(form.daily_test_drive_goal) || null,
      monthly_sales_goal: Number(form.monthly_sales_goal) || null,
      minimum_daily_score: Number(form.minimum_daily_score) || null,
      avatar_initials: form.avatar_initials || form.full_name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2),
    };
    if (isEdit) {
      await base44.entities.TeamMember.update(member.id, payload);
    } else {
      await base44.entities.TeamMember.create(payload);
    }
    setSaving(false);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60" onClick={onClose}>
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-black">{isEdit ? "Edit" : "Add"} Team Member</h2>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>

        <div className="p-6 space-y-5">
          {/* Identity */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Full Name *</Label>
              <Input className="mt-1" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} placeholder="e.g. Ryan Smith" />
            </div>
            <div>
              <Label>Email *</Label>
              <Input className="mt-1" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="ryan@dealership.com" />
              <p className="text-xs text-slate-400 mt-1">Used to auto-link their app login — must match their sign-in email.</p>
            </div>
            <div>
              <Label>Initials</Label>
              <Input className="mt-1" maxLength={2} value={form.avatar_initials} onChange={(e) => set("avatar_initials", e.target.value.toUpperCase())} placeholder="RS" />
            </div>
          </div>

          {/* Role */}
          <div>
            <Label>Role</Label>
            <div className="flex gap-2 mt-1 flex-wrap">
              {["Sales Rep", "Manager", "Admin", "Staff"].map((r) => (
                <button key={r} type="button" onClick={() => set("role", r)}
                  className={`px-4 py-2 rounded-lg text-sm font-bold border-2 transition-all ${form.role === r ? "bg-black text-white border-black" : "bg-white text-slate-600 border-slate-200"}`}>
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Status */}
          <div>
            <Label>Status</Label>
            <div className="flex gap-2 mt-1">
              {[true, false].map((val) => (
                <button key={String(val)} type="button" onClick={() => set("active", val)}
                  className={`px-4 py-2 rounded-lg text-sm font-bold border-2 transition-all ${form.active === val ? val ? "bg-green-600 text-white border-green-600" : "bg-red-500 text-white border-red-500" : "bg-white text-slate-600 border-slate-200"}`}>
                  {val ? "Active" : "Inactive"}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Goals */}
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Daily Goals</div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label className="text-xs">Calls</Label>
                <Input type="number" min="0" className="mt-1" value={form.daily_call_goal} onChange={(e) => set("daily_call_goal", e.target.value)} placeholder="20" />
              </div>
              <div>
                <Label className="text-xs">Appointments</Label>
                <Input type="number" min="0" className="mt-1" value={form.daily_appointment_goal} onChange={(e) => set("daily_appointment_goal", e.target.value)} placeholder="3" />
              </div>
              <div>
                <Label className="text-xs">Test Drives</Label>
                <Input type="number" min="0" className="mt-1" value={form.daily_test_drive_goal} onChange={(e) => set("daily_test_drive_goal", e.target.value)} placeholder="2" />
              </div>
            </div>
          </div>

          {/* Monthly & Score */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Monthly Sales Goal (units)</Label>
              <Input type="number" min="0" className="mt-1" value={form.monthly_sales_goal} onChange={(e) => set("monthly_sales_goal", e.target.value)} placeholder="12" />
            </div>
            <div>
              <Label>Min. Daily Score</Label>
              <Input type="number" min="0" max="100" className="mt-1" value={form.minimum_daily_score} onChange={(e) => set("minimum_daily_score", e.target.value)} placeholder="60" />
            </div>
          </div>

          {/* Default days off */}
          <div>
            <Label>Default Days Off</Label>
            <div className="flex gap-1.5 mt-2 flex-wrap">
              {DAYS.map((day) => (
                <button key={day} type="button" onClick={() => toggleDay(day)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border-2 transition-all ${form.day_off_default.includes(day) ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t px-6 py-4">
          <Button className="w-full bg-black text-white" disabled={!form.full_name || !form.email || saving} onClick={handleSave}>
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Member"}
          </Button>
        </div>
      </div>
    </div>
  );
}