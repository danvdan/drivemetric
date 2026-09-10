import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Building2, MapPin, Clock, Target, Save, Loader2 } from "lucide-react";

function SectionCard({ icon: Icon, title, description, children }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="w-5 h-5 text-slate-500" />
          {title}
        </CardTitle>
        {description && <p className="text-xs text-slate-500 font-normal">{description}</p>}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-bold text-slate-600 uppercase tracking-wide">{label}</Label>
      {children}
    </div>
  );
}

export default function BusinessProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const dealershipId = user?.dealership_id;

  const { data: dealership, isLoading: loadingDealer } = useQuery({
    queryKey: ["dealership", dealershipId],
    queryFn: async () => {
      const all = await base44.entities.Dealership.list();
      return all.find((d) => d.id === dealershipId) || null;
    },
    enabled: !!dealershipId,
  });

  const { data: settings, isLoading: loadingSettings } = useQuery({
    queryKey: ["dealershipSettings", dealershipId],
    queryFn: async () => {
      const all = await base44.entities.DealershipSettings.list();
      return all.find((s) => s.dealership_id === dealershipId) || null;
    },
    enabled: !!dealershipId,
  });

  const [form, setForm] = useState({
    name: "",
    brand: "",
    city: "",
    province: "",
    phone: "",
    email: "",
    address: "",
    logo_url: "",
    sales_day_start: "09:00",
    sales_day_end: "18:00",
    checkout_due_time: "18:00",
    reminder_time: "17:00",
    escalation_time: "18:30",
    default_daily_call_goal: 20,
    default_daily_appointment_goal: 3,
    default_daily_test_drive_goal: 2,
    default_minimum_daily_score: 60,
    default_monthly_sales_goal: 12,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (dealership) {
      setForm((f) => ({
        ...f,
        name: dealership.name || "",
        brand: dealership.brand || "",
        city: dealership.city || "",
        province: dealership.province || "",
        phone: dealership.phone || "",
        email: dealership.email || "",
        address: dealership.address || "",
        logo_url: dealership.logo_url || "",
      }));
    }
  }, [dealership]);

  useEffect(() => {
    if (settings) {
      setForm((f) => ({
        ...f,
        sales_day_start: settings.sales_day_start || f.sales_day_start,
        sales_day_end: settings.sales_day_end || f.sales_day_end,
        checkout_due_time: settings.checkout_due_time || f.checkout_due_time,
        reminder_time: settings.reminder_time || f.reminder_time,
        escalation_time: settings.escalation_time || f.escalation_time,
        default_daily_call_goal: settings.default_daily_call_goal ?? f.default_daily_call_goal,
        default_daily_appointment_goal: settings.default_daily_appointment_goal ?? f.default_daily_appointment_goal,
        default_daily_test_drive_goal: settings.default_daily_test_drive_goal ?? f.default_daily_test_drive_goal,
        default_minimum_daily_score: settings.default_minimum_daily_score ?? f.default_minimum_daily_score,
        default_monthly_sales_goal: settings.default_monthly_sales_goal ?? f.default_monthly_sales_goal,
      }));
    }
  }, [settings]);

  const update = (key) => (e) => {
    const val = e.target.type === "number" ? Number(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [key]: val }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const dealerPayload = {
        name: form.name,
        brand: form.brand,
        city: form.city,
        province: form.province,
        phone: form.phone,
        email: form.email,
        address: form.address,
        logo_url: form.logo_url,
      };
      if (dealership?.id) {
        await base44.entities.Dealership.update(dealership.id, dealerPayload);
      } else {
        await base44.entities.Dealership.create({ ...dealerPayload, ownerUserId: user.id });
      }

      const settingsPayload = {
        dealership_id: dealershipId,
        sales_day_start: form.sales_day_start,
        sales_day_end: form.sales_day_end,
        checkout_due_time: form.checkout_due_time,
        reminder_time: form.reminder_time,
        escalation_time: form.escalation_time,
        default_daily_call_goal: Number(form.default_daily_call_goal) || 0,
        default_daily_appointment_goal: Number(form.default_daily_appointment_goal) || 0,
        default_daily_test_drive_goal: Number(form.default_daily_test_drive_goal) || 0,
        default_minimum_daily_score: Number(form.default_minimum_daily_score) || 0,
        default_monthly_sales_goal: Number(form.default_monthly_sales_goal) || 0,
      };
      if (settings?.id) {
        await base44.entities.DealershipSettings.update(settings.id, settingsPayload);
      } else {
        await base44.entities.DealershipSettings.create(settingsPayload);
      }

      queryClient.invalidateQueries({ queryKey: ["dealership", dealershipId] });
      queryClient.invalidateQueries({ queryKey: ["dealershipSettings", dealershipId] });
      queryClient.invalidateQueries({ queryKey: ["dealershipSettings"] });

      toast({ title: "Business profile saved", description: "Your dealership identity and settings are updated." });
    } catch (e) {
      console.error("BusinessProfile save error:", e);
      toast({ variant: "destructive", title: "Couldn't save", description: e?.message || "Please try again." });
    }
    setSaving(false);
  };

  if (user?.role !== "admin") return <Navigate to="/" replace />;

  if (loadingDealer || loadingSettings) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-7 h-7 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-16">
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <Building2 className="w-7 h-7" />
          <div>
            <h1 className="text-xl font-black leading-tight">Business Profile</h1>
            <p className="text-slate-300 text-xs">Your dealership identity and operating setup.</p>
          </div>
        </div>
      </div>

      <SectionCard icon={Building2} title="Business Identity" description="How your dealership appears across DriveMetric.">
        <Field label="Dealership Name">
          <Input value={form.name} onChange={update("name")} placeholder="Honda Red Deer" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Brand">
            <Input value={form.brand} onChange={update("brand")} placeholder="Honda" />
          </Field>
          <Field label="Logo URL">
            <Input value={form.logo_url} onChange={update("logo_url")} placeholder="https://…" />
          </Field>
        </div>
      </SectionCard>

      <SectionCard icon={MapPin} title="Location & Contact" description="Where you are and how to reach you.">
        <Field label="Street Address">
          <Input value={form.address} onChange={update("address")} placeholder="123 Main St" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="City">
            <Input value={form.city} onChange={update("city")} placeholder="Red Deer" />
          </Field>
          <Field label="Province / State">
            <Input value={form.province} onChange={update("province")} placeholder="AB" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone">
            <Input value={form.phone} onChange={update("phone")} placeholder="(555) 123-4567" />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={update("email")} placeholder="sales@honda.com" />
          </Field>
        </div>
      </SectionCard>

      <SectionCard icon={Clock} title="Operating Hours" description="Sales day hours power time-aware coaching.">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Day Start">
            <Input type="time" value={form.sales_day_start} onChange={update("sales_day_start")} />
          </Field>
          <Field label="Day End">
            <Input type="time" value={form.sales_day_end} onChange={update("sales_day_end")} />
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Checkout Due">
            <Input type="time" value={form.checkout_due_time} onChange={update("checkout_due_time")} />
          </Field>
          <Field label="Reminder">
            <Input type="time" value={form.reminder_time} onChange={update("reminder_time")} />
          </Field>
          <Field label="Escalation">
            <Input type="time" value={form.escalation_time} onChange={update("escalation_time")} />
          </Field>
        </div>
      </SectionCard>

      <SectionCard icon={Target} title="Daily Goals & Targets" description="Defaults applied to new team members.">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Daily Call Goal">
            <Input type="number" min="0" value={form.default_daily_call_goal} onChange={update("default_daily_call_goal")} />
          </Field>
          <Field label="Daily Appt Goal">
            <Input type="number" min="0" value={form.default_daily_appointment_goal} onChange={update("default_daily_appointment_goal")} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Daily Test Drive Goal">
            <Input type="number" min="0" value={form.default_daily_test_drive_goal} onChange={update("default_daily_test_drive_goal")} />
          </Field>
          <Field label="Minimum Daily Score">
            <Input type="number" min="0" value={form.default_minimum_daily_score} onChange={update("default_minimum_daily_score")} />
          </Field>
        </div>
        <Field label="Monthly Sales Goal">
          <Input type="number" min="0" value={form.default_monthly_sales_goal} onChange={update("default_monthly_sales_goal")} />
        </Field>
      </SectionCard>

      <Button onClick={handleSave} disabled={saving || !form.name} className="w-full bg-black text-white h-12 text-base font-black">
        {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving…</> : <><Save className="w-4 h-4 mr-2" /> Save Profile</>}
      </Button>
    </div>
  );
}