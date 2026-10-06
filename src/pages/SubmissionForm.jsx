import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { CheckCircle2, ClipboardList, ChevronDown, Car } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

import { localDateString } from "@/lib/localDate";
import { useMyPulse, syncPulseFromCheckout } from "@/hooks/usePulse";
import { trackUsage, trackUsageOnce } from "@/lib/usageTracking";

const EMPTY_FORM = {
  salesperson: "",
  date: "",
  callsMade: "",
  testDrives: "",
  appointmentsBooked: "",
  freshCustomers: "",
  dailySalesGoal: "",
  soldCarToday: false,
  tasksCompleted: false,
  hotCustomersFollowedUp: false,
  internetLeadLogUpdated: "",
  tomorrowsDeliveriesChecked: false,
  appointmentsBookedInMarket: false,
  vehiclesParked: false,
  managerHelpNeeded: false,
  productiveRating: "",
  objections: "",
  notes: "",
  tomorrowAttackPlan: "",
};

// Dynamic team members loaded from TeamMember entity (see useTeamMembers hook)

function calcMaxScore(form) {
  return form.internetLeadLogUpdated === "N/A" ? 90 : 100;
}

function calcScore(form) {
  let score = 0;
  const maxScore = calcMaxScore(form);
  if (form.tasksCompleted) score += 15;
  if (form.hotCustomersFollowedUp) score += 15;
  if (form.internetLeadLogUpdated === "Yes" || form.internetLeadLogUpdated === "N/A") score += 10;
  if (form.tomorrowsDeliveriesChecked) score += 10;
  if (form.appointmentsBookedInMarket) score += 10;
  if (form.vehiclesParked) score += 5;
  const calls = Number(form.callsMade) || 0;
  const drives = Number(form.testDrives) || 0;
  const appts = Number(form.appointmentsBooked) || 0;
  score += Math.min(15, calls * 1.5);
  score += Math.min(10, drives * 5);
  score += Math.min(10, appts * 5);
  if (form.productiveRating === "YES") score += 5;
  return Math.round(Math.min(maxScore, score));
}

function calcStatus(score, form) {
  const maxScore = calcMaxScore(form);
  const pct = (score / maxScore) * 100;
  if (pct >= 70) return "Green";
  if (pct >= 40) return "Yellow";
  return "Red";
}

function YesNo({ field, label, value, onChange }) {
  return (
    <div className="p-3 rounded-lg bg-background border border-slate-200 dark:border-slate-700">
      <p className="text-sm font-semibold text-foreground mb-2">{label}</p>
      <div className="flex gap-2">
        {[true, false].map((val) => (
          <button
            key={String(val)}
            type="button"
            onClick={() => onChange(field, val)}
            className={`flex-1 py-2 rounded-lg text-sm font-bold border-2 transition-all ${
              value === val
                ? val
                  ? "bg-green-600 text-white border-green-600"
                  : "bg-red-500 text-white border-red-500"
                : "bg-background text-muted-foreground border-slate-200 dark:border-slate-700 hover:border-slate-400"
            }`}
          >
            {val ? "Yes" : "No"}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SubmissionForm() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const repName = user?.salesperson_name || "";
  const today = localDateString();
  const { names: teamNames, members: teamMembers } = useTeamMembers();

  const [form, setForm] = useState({ ...EMPTY_FORM, date: today });
  const [editingId, setEditingId] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [salesList, setSalesList] = useState([{ saleType: "New", isServiceDrive: false, isBuyIn: false, notes: "" }]);

  useEffect(() => {
    trackUsageOnce(user, "checkout_opened", { actor_role: user?.role || "unknown" });
  }, [user?.id, user?.role]);

  // Track whether we've seeded the name from the user object
  const nameSeeded = useRef(false);

  // Seed salesperson name from user once it's available (non-admin only)
  useEffect(() => {
    if (!isAdmin && repName && !nameSeeded.current) {
      nameSeeded.current = true;
      setForm(f => ({ ...f, salesperson: repName }));
    }
  }, [repName, isAdmin]);

  // Handle URL params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sp = params.get("salesperson");
    const dt = params.get("date");
    if (sp || dt) {
      setForm(f => ({
        ...f,
        salesperson: sp || f.salesperson,
        date: dt || f.date,
      }));
    }
  }, []);

  const salesperson = isAdmin ? form.salesperson : (repName || form.salesperson);
  const selectedMember = isAdmin
    ? teamMembers.find((m) => m.full_name === salesperson)
    : teamMembers.find((m) => m.user_id === user?.id) || teamMembers.find((m) => m.full_name === salesperson);
  const selectedUserId = isAdmin ? selectedMember?.user_id : user?.id;

  const { data: existing } = useQuery({
    queryKey: ["submission", selectedUserId || salesperson, form.date],
    queryFn: () => selectedUserId
      ? base44.entities.EndOfDaySubmission.filter({ user_id: selectedUserId, date: form.date })
      : base44.entities.EndOfDaySubmission.filter({ salesperson, date: form.date }),
    // For non-admins, don't query until we actually have their identity resolved.
    enabled: !!salesperson && !!form.date && (isAdmin ? true : !!user?.id),
  });

  // Live Pulse for today (pre-fills the checkout with the rep's live numbers)
  const { pulse: myPulse } = useMyPulse(form.date);

  useEffect(() => {
    if (existing && existing.length > 0) {
      const rec = existing[0];
      setEditingId(rec.id);
      setForm({
        salesperson: rec.salesperson || "",
        date: rec.date || today,
        callsMade: rec.callsMade ?? "",
        testDrives: rec.testDrives ?? "",
        appointmentsBooked: rec.appointmentsBooked ?? "",
        freshCustomers: rec.freshCustomers ?? "",
        dailySalesGoal: rec.dailySalesGoal ?? "",
        soldCarToday: !!rec.soldCarToday,
        tasksCompleted: !!rec.tasksCompleted,
        hotCustomersFollowedUp: !!rec.hotCustomersFollowedUp,
        internetLeadLogUpdated: rec.internetLeadLogUpdated || "",
        tomorrowsDeliveriesChecked: !!rec.tomorrowsDeliveriesChecked,
        appointmentsBookedInMarket: !!rec.appointmentsBookedInMarket,
        vehiclesParked: !!rec.vehiclesParked,
        managerHelpNeeded: !!rec.managerHelpNeeded,
        productiveRating: rec.productiveRating || "",
        objections: rec.objections || "",
        notes: rec.notes || "",
        tomorrowAttackPlan: rec.tomorrowAttackPlan || "",
      });
    } else if (existing && existing.length === 0) {
      setEditingId(null);
      const prefill = (!isAdmin && myPulse) ? {
        callsMade: myPulse.calls != null ? String(myPulse.calls) : "",
        testDrives: myPulse.test_drives != null ? String(myPulse.test_drives) : "",
        appointmentsBooked: myPulse.appointments != null ? String(myPulse.appointments) : "",
        freshCustomers: myPulse.fresh_customers != null ? String(myPulse.fresh_customers) : "",
      } : {};
      setForm(f => ({ ...EMPTY_FORM, salesperson: f.salesperson, date: f.date, ...prefill }));
    }
  }, [existing, myPulse, isAdmin]);

  // Load existing sales for this checkout (when editing)
  const { data: existingCheckoutSales = [] } = useQuery({
    queryKey: ["checkoutSales", editingId],
    queryFn: () => editingId ? base44.entities.CarSale.filter({ source_checkout_id: editingId }) : [],
    enabled: !!editingId,
  });

  useEffect(() => {
    if (editingId && existingCheckoutSales.length > 0) {
      setSalesList(existingCheckoutSales.filter(s => !s.voided).map(s => ({
        id: s.id,
        saleType: s.saleType || "New",
        isServiceDrive: s.isServiceDrive || false,
        isBuyIn: s.isBuyIn || false,
        notes: s.notes || "",
      })));
    }
  }, [editingId, existingCheckoutSales]);

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }));

  const save = useMutation({
    onMutate: async () => {
      // Optimistically show submitted state immediately
      setSubmitted(true);
    },
    mutationFn: async () => {
      const effectiveSalesperson = isAdmin ? form.salesperson : repName;
      const score = calcScore(form);
      const status = calcStatus(score, form);

      // user_id is authoritative. Managers may only submit for a TeamMember that is linked
      // to a user in this dealership; never fall back to the manager's own ID.
      const targetUserId = isAdmin ? selectedMember?.user_id : user?.id;
      if (!targetUserId) {
        throw new Error(`${effectiveSalesperson || "This rep"} is not linked to a DriveMetric user yet. Link the rep account before submitting their checkout.`);
      }

      const payload = {
        ...form,
        salesperson: effectiveSalesperson,
        user_id: targetUserId,
        dealership_id: user?.dealership_id,
        callsMade: Number(form.callsMade) || 0,
        testDrives: Number(form.testDrives) || 0,
        appointmentsBooked: Number(form.appointmentsBooked) || 0,
        freshCustomers: Number(form.freshCustomers) || 0,
        dailySalesGoal: Number(form.dailySalesGoal) || 0,
        score,
        status,
      };
      const result = editingId
        ? await base44.entities.EndOfDaySubmission.update(editingId, payload)
        : await base44.entities.EndOfDaySubmission.create(payload);

      const checkoutId = editingId || result?.id;

      // Sync multiple CarSale records with the salesList array
      if (checkoutId) {
        const prevSales = await base44.entities.CarSale.filter({ source_checkout_id: checkoutId });
        if (form.soldCarToday && effectiveSalesperson) {
          const prevIds = new Set(prevSales.map(s => s.id));
          for (const sale of salesList) {
            const salePayload = {
              salesperson: effectiveSalesperson,
              user_id: targetUserId,
              date: form.date,
              saleType: sale.saleType,
              isServiceDrive: sale.isServiceDrive,
              isBuyIn: sale.isBuyIn,
              notes: sale.notes,
              source_checkout_id: checkoutId,
              dealership_id: user?.dealership_id,
              voided: false,
            };
            if (sale.id) {
              await base44.entities.CarSale.update(sale.id, salePayload);
              prevIds.delete(sale.id);
            } else {
              await base44.entities.CarSale.create(salePayload);
            }
          }
          // Void any sales that were removed from the list
          for (const id of prevIds) {
            await base44.entities.CarSale.update(id, { voided: true });
          }
        } else if (!form.soldCarToday && prevSales.length > 0) {
          // Rep un-checked "sold car" — void all linked sales
          for (const sale of prevSales) {
            await base44.entities.CarSale.update(sale.id, { voided: true });
          }
        }
      }
      return { result, targetUserId, effectiveSalesperson };
    },
    onSuccess: async (saved) => {
      queryClient.invalidateQueries({ queryKey: ["submission"] });
      queryClient.invalidateQueries({ queryKey: ["endOfDaySubmissions"] });
      queryClient.invalidateQueries({ queryKey: ["coachMemory"] });
      queryClient.invalidateQueries({ queryKey: ["todaysMove"] });
      toast({ title: editingId ? "Updated!" : "Submitted!", description: "Your checkout is saved." });
      void trackUsage(user, "checkout_completed", { editing: !!editingId, salesperson: saved?.effectiveSalesperson || "" });
      // Reconcile active coaching commitments against this submission (no LLM)
      try {
        const effectiveSalesperson = saved?.effectiveSalesperson || (isAdmin ? form.salesperson : repName);
        await base44.functions.invoke("reconcileCommitments", {
          submission: {
            salesperson: effectiveSalesperson,
            user_id: saved?.targetUserId,
            dealership_id: user?.dealership_id,
            date: form.date,
            callsMade: Number(form.callsMade) || 0,
            testDrives: Number(form.testDrives) || 0,
            appointmentsBooked: Number(form.appointmentsBooked) || 0,
            hotCustomersFollowedUp: !!form.hotCustomersFollowedUp,
            soldCarToday: !!form.soldCarToday,
          },
        });
      } catch (e) {
        console.error("reconcileCommitments failed:", e);
      }
      // Sync Live Pulse to the final checkout numbers (CarSale stays authoritative for units).
      try {
        const effectiveSalesperson = saved?.effectiveSalesperson || (isAdmin ? form.salesperson : repName);
        const unitsToday = form.soldCarToday ? salesList.length : 0;
        await syncPulseFromCheckout({ user, targetUserId: saved?.targetUserId, salesperson: effectiveSalesperson, date: form.date, checkout: form, unitsToday });
        queryClient.invalidateQueries({ queryKey: ["dailyPulse"] });
      } catch (e) {
        console.error("pulse sync failed:", e);
      }
    },
    onError: (err) => {
      // Roll back the optimistic update
      setSubmitted(false);
      toast({
        title: "Submission failed",
        description: err?.message || "Could not save. Make sure your profile name is set correctly.",
        variant: "destructive",
      });
    },
  });

  const score = calcScore(form);
  const maxScore = calcMaxScore(form);
  const status = calcStatus(score, form);
  const canSubmit = form.productiveRating && (isAdmin ? !!form.salesperson : !!repName);

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto mt-20 text-center space-y-4">
        <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto" />
        <h2 className="text-2xl font-black">Checkout Saved!</h2>
        <p className="text-slate-500">Score: <strong>{score}</strong> — Status: <strong>{status}</strong></p>
        <Button variant="outline" onClick={() => navigate("/")}>Back to Dashboard</Button>
        <Button onClick={() => { setSubmitted(false); setForm({ ...EMPTY_FORM, salesperson: isAdmin ? "" : repName, date: TODAY }); setEditingId(null); }}>
          Submit Another
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16 bg-background min-h-screen text-foreground">
      {/* Header */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <ClipboardList className="w-8 h-8" />
          <div>
            <h1 className="text-2xl font-black">Daily End-of-Day Checkout</h1>
            <p className="text-slate-300 text-sm">Fill out before you leave for the day.</p>
          </div>
        </div>
      </div>

      {/* Who Are You */}
      <Card>
        <CardHeader><CardTitle>Who Are You?</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Your Name</Label>
            {isAdmin ? (
              <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
                <DrawerTrigger asChild>
                  <button
                    type="button"
                    className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-black flex items-center justify-between text-left"
                  >
                    <span className={form.salesperson ? "text-foreground font-semibold" : "text-slate-400"}>
                      {form.salesperson || "-- Select name --"}
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </button>
                </DrawerTrigger>
                <DrawerContent>
                  <DrawerHeader><DrawerTitle>Select Salesperson</DrawerTitle></DrawerHeader>
                  <div className="px-4 pb-8 space-y-1" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 2rem)" }}>
                    {teamNames.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => { set("salesperson", p); setDrawerOpen(false); }}
                        className={`w-full text-left px-4 py-3 rounded-xl text-sm font-semibold transition-colors select-none ${
                          form.salesperson === p ? "bg-black text-white" : "bg-slate-100 dark:bg-slate-800 text-foreground hover:bg-slate-200 dark:hover:bg-slate-700"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </DrawerContent>
              </Drawer>
            ) : (
              <div className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-700 font-semibold">
                {repName || "Loading your profile..."}
              </div>
            )}
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" className="mt-1" value={form.date} onChange={(e) => set("date", e.target.value)} />
          </div>
          {editingId && (
            <div className="text-xs text-amber-600 font-semibold bg-amber-50 rounded-lg p-2 border border-amber-200">
              Editing existing submission for {salesperson} on {form.date}
            </div>
          )}
        </CardContent>
      </Card>

      {!editingId && !isAdmin && myPulse && (
        <Card className="border-emerald-300 bg-emerald-50">
          <CardContent className="p-4">
            <div className="text-xs font-black text-emerald-700 uppercase tracking-wide">Pulled from Live Pulse</div>
            <div className="text-sm font-bold text-slate-800 mt-1">
              {Number(myPulse.calls) || 0} calls · {Number(myPulse.appointments) || 0} appts · {Number(myPulse.test_drives) || 0} drives · {Number(myPulse.fresh_customers) || 0} fresh
            </div>
            <p className="text-xs text-slate-500 mt-1">Are these correct? If yes, skip the typing. If not, edit the numbers below.</p>
            <button
              type="button"
              onClick={() => document.getElementById("checkout-checklist")?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="mt-3 w-full rounded-lg bg-emerald-600 text-white py-2.5 text-sm font-black"
            >
              YES — CONTINUE
            </button>
          </CardContent>
        </Card>
      )}

      {/* Numbers */}
      <Card>
        <CardHeader><CardTitle>Today's Numbers</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { field: "callsMade", label: "Calls Made" },
            { field: "testDrives", label: "Test Drives" },
            { field: "appointmentsBooked", label: "Appts Booked" },
            { field: "freshCustomers", label: "Fresh Customers" },
            { field: "dailySalesGoal", label: "Daily Sales Goal" },
          ].map(({ field, label }) => (
            <div key={field}>
              <Label>{label}</Label>
              <Input
                type="number"
                min="0"
                className="mt-1"
                placeholder="0"
                value={form[field]}
                onChange={(e) => set(field, e.target.value)}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Checklist */}
      <div id="checkout-checklist" className="scroll-mt-16">
      <Card>
        <CardHeader><CardTitle>End-of-Day Checklist</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <YesNo field="tasksCompleted" label="All tasks completed" value={form.tasksCompleted} onChange={set} />
          <YesNo field="hotCustomersFollowedUp" label="All hot customers followed up with" value={form.hotCustomersFollowedUp} onChange={set} />

          {/* Internet lead log — 3 options */}
          <div className="p-3 rounded-lg bg-background border border-slate-200 dark:border-slate-700">
            <p className="text-sm font-semibold text-foreground mb-2">Internet lead log updated</p>
            <div className="flex gap-2">
              {["Yes", "No", "N/A"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => set("internetLeadLogUpdated", opt)}
                  className={`flex-1 py-2 rounded-lg text-sm font-bold border-2 transition-all ${
                    form.internetLeadLogUpdated === opt
                      ? opt === "Yes" ? "bg-green-600 text-white border-green-600"
                        : opt === "No" ? "bg-red-500 text-white border-red-500"
                        : "bg-slate-500 text-white border-slate-500"
                      : "bg-background text-muted-foreground border-slate-200 dark:border-slate-700 hover:border-slate-400"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <YesNo field="tomorrowsDeliveriesChecked" label="Tomorrow's deliveries checked and inspected" value={form.tomorrowsDeliveriesChecked} onChange={set} />
          <YesNo field="appointmentsBookedInMarket" label="Appointments booked in Market" value={form.appointmentsBookedInMarket} onChange={set} />
          <YesNo field="vehiclesParked" label="Vehicles parked from today" value={form.vehiclesParked} onChange={set} />
          <YesNo field="soldCarToday" label="Sold a car today" value={form.soldCarToday} onChange={set} />

          {form.soldCarToday && (
            <div className="ml-2 p-4 rounded-xl border-2 border-green-200 bg-green-50 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-green-800 font-bold text-sm">
                  <Car className="w-4 h-4" />
                  Log Sales for Commissions
                </div>
                <span className="text-xs text-green-600 font-bold">{salesList.length} sale(s)</span>
              </div>

              {salesList.map((sale, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-green-200 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase">Sale #{idx + 1}</span>
                    {salesList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSalesList(s => s.filter((_, i) => i !== idx))}
                        className="text-xs text-red-500 font-bold hover:text-red-700"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Sale Type</p>
                    <div className="flex gap-2">
                      {["New", "Used"].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSalesList(s => s.map((sl, i) => i === idx ? { ...sl, saleType: t } : sl))}
                          className={`flex-1 py-2 rounded-lg text-sm font-bold border-2 transition-all ${
                            sale.saleType === t ? "bg-black text-white border-black" : "bg-background text-muted-foreground border-slate-200 dark:border-slate-700 hover:border-slate-400"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-500 uppercase">Bonuses</p>
                    {[
                      { key: "isServiceDrive", label: "Service Drive sale (+$200)" },
                      { key: "isBuyIn", label: "Prospected Buy-In (+$500)" },
                    ].map(({ key, label }) => (
                      <label key={key} className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sale[key]}
                          onChange={(e) => setSalesList(s => s.map((sl, i) => i === idx ? { ...sl, [key]: e.target.checked } : sl))}
                          className="w-4 h-4 rounded"
                        />
                        <span className="text-sm text-slate-700">{label}</span>
                      </label>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Sale Notes (optional)</p>
                    <textarea
                      className="w-full border rounded-lg px-3 py-2 text-sm h-14 resize-none bg-background"
                      placeholder="e.g. CR-V lease, trade-in involved..."
                      value={sale.notes}
                      onChange={(e) => setSalesList(s => s.map((sl, i) => i === idx ? { ...sl, notes: e.target.value } : sl))}
                    />
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => setSalesList(s => [...s, { saleType: "New", isServiceDrive: false, isBuyIn: false, notes: "" }])}
                className="w-full py-2 rounded-lg text-sm font-bold border-2 border-dashed border-green-300 text-green-700 hover:bg-green-50 transition-colors"
              >
                + Add Another Sale
              </button>
            </div>
          )}

          <YesNo field="managerHelpNeeded" label="I need manager help" value={form.managerHelpNeeded} onChange={set} />
        </CardContent>
      </Card>
      </div>

      {/* Productive Rating */}
      <Card>
        <CardHeader><CardTitle>Was today productive?</CardTitle></CardHeader>
        <CardContent className="flex gap-3">
          {["YES", "MEH", "NO"].map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => set("productiveRating", opt)}
              className={`flex-1 py-3 rounded-xl font-bold text-sm border-2 transition-all ${
                form.productiveRating === opt
                  ? opt === "YES" ? "bg-green-600 text-white border-green-600"
                    : opt === "MEH" ? "bg-amber-500 text-white border-amber-500"
                    : "bg-red-500 text-white border-red-500"
                  : "bg-background text-muted-foreground border-slate-200 dark:border-slate-700 hover:border-slate-400"
              }`}
            >
              {opt}
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardHeader><CardTitle>Notes and Plans</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Objections / Roadblocks</Label>
            <Textarea className="mt-1" placeholder="Any deals stuck? Objections you ran into today?" value={form.objections} onChange={(e) => set("objections", e.target.value)} />
          </div>
          <div>
            <Label>Notes for Manager</Label>
            <Textarea className="mt-1" placeholder="Anything a manager should know?" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>
          <div>
            <Label>What is your first move tomorrow?</Label>
            <Textarea className="mt-1" placeholder="Example: Call back Mike on the CR-V, confirm Sarah's 10:15 appointment..." value={form.tomorrowAttackPlan} onChange={(e) => set("tomorrowAttackPlan", e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {/* Score */}
      <div className="flex items-center justify-between bg-slate-50 border rounded-xl p-4">
        <div>
          <div className="text-sm text-slate-500">Your Score</div>
          <div className="text-3xl font-black">{score} / {maxScore}</div>
        </div>
        <div className={`text-lg font-black px-4 py-2 rounded-full ${
          status === "Green" ? "bg-green-100 text-green-800"
          : status === "Yellow" ? "bg-amber-100 text-amber-800"
          : "bg-red-100 text-red-800"
        }`}>
          {status}
        </div>
      </div>

      {!form.productiveRating && (
        <div className="text-center text-sm text-amber-600 font-semibold bg-amber-50 border border-amber-200 rounded-xl p-3">
          Please select whether today was productive (YES / MEH / NO) above before submitting.
        </div>
      )}

      <Button
        className="w-full text-lg py-6"
        onClick={() => save.mutate()}
        disabled={save.isPending || !canSubmit}
      >
        {save.isPending ? "Saving..." : editingId ? "Update Checkout" : "Finish Checkout"}
      </Button>
    </div>
  );
}