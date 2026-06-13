import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { CheckCircle2, ClipboardList, ChevronDown, Car } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";



const TODAY = new Date().toISOString().split("T")[0];

const EMPTY_FORM = {
  salesperson: "",
  date: TODAY,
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

// Normalize score as a % of applicable max before applying thresholds
function calcStatus(score, form) {
  const maxScore = calcMaxScore(form);
  const pct = (score / maxScore) * 100;
  if (pct >= 70) return "Green";
  if (pct >= 40) return "Yellow";
  return "Red";
}

const SALESPEOPLE = [
  "CJ", "Ryan", "Kamal", "Mike", "Ghanim", "Emily", "Arkadii", "Keara", "Braiden", "John"
];

function getSalespersonFromUser(user) {
  return user?.salesperson_name || "";
}

function YesNo({ field, label, form, set }) {
  return (
    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
      <div className="text-sm font-medium mb-2 text-slate-900">{label}</div>
      <div className="flex gap-2">
        {[true, false].map((val) => (
          <button
            key={String(val)}
            type="button"
            onClick={() => set(field, val)}
            className={`flex-1 py-1.5 rounded-lg text-sm font-bold border-2 transition-all ${
              form[field] === val
                ? val ? "bg-green-600 text-white border-green-600" : "bg-red-500 text-white border-red-500"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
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
  const repName = isAdmin ? "" : getSalespersonFromUser(user);

  const [form, setForm] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const salesperson = params.get("salesperson") || repName || "";
    const date = params.get("date") || TODAY;
    return { ...EMPTY_FORM, salesperson, date };
  });

  // Once user loads, auto-fill rep name if not set
  useEffect(() => {
    if (repName && !form.salesperson) {
      setForm(f => ({ ...f, salesperson: repName }));
    }
  }, [repName]);

  // Effective salesperson: prefer form value, fall back to repName for non-admins
  const effectiveSalesperson = form.salesperson || repName;
  const [editingId, setEditingId] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saleDetails, setSaleDetails] = useState({ saleType: "New", isServiceDrive: false, isBuyIn: false, notes: "" });

  const { data: existing } = useQuery({
    queryKey: ["submission", effectiveSalesperson, form.date],
    queryFn: () =>
      base44.entities.EndOfDaySubmission.filter({
        salesperson: effectiveSalesperson,
        date: form.date,
      }),
    enabled: !!effectiveSalesperson && !!form.date,
  });

  useEffect(() => {
    if (existing && existing.length > 0) {
      const rec = existing[0];
      setEditingId(rec.id);
      setForm({
        salesperson: rec.salesperson || "",
        date: rec.date || TODAY,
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
      setForm((f) => ({ ...EMPTY_FORM, salesperson: f.salesperson || repName || effectiveSalesperson, date: f.date }));
    }
  }, [existing]);

  const save = useMutation({
    mutationFn: async () => {
      const score = calcScore(form);
      const status = calcStatus(score, form);
      const payload = {
        ...form,
        callsMade: Number(form.callsMade) || 0,
        testDrives: Number(form.testDrives) || 0,
        appointmentsBooked: Number(form.appointmentsBooked) || 0,
        freshCustomers: Number(form.freshCustomers) || 0,
        dailySalesGoal: Number(form.dailySalesGoal) || 0,
        score,
        status,
      };
      // Save the EOD submission first
      const result = editingId
        ? await base44.entities.EndOfDaySubmission.update(editingId, payload)
        : await base44.entities.EndOfDaySubmission.create(payload);

      // If sold a car, also log the CarSale record (best-effort, don't fail submission if this errors)
      if (form.soldCarToday && effectiveSalesperson) {
        try {
          await base44.entities.CarSale.create({
            salesperson: effectiveSalesperson,
            date: form.date,
            saleType: saleDetails.saleType,
            isServiceDrive: saleDetails.isServiceDrive,
            isBuyIn: saleDetails.isBuyIn,
            notes: saleDetails.notes,
          });
        } catch (saleErr) {
          console.warn("CarSale log failed, but EOD submission was saved:", saleErr);
        }
      }

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["submission"] });
      queryClient.invalidateQueries({ queryKey: ["endOfDaySubmissions"] });
      setSubmitted(true);
      toast({ title: editingId ? "Updated!" : "Submitted!", description: "Your checkout is saved." });
    },
    onError: (err) => {
      toast({
        title: "Submission failed",
        description: err?.message || "Could not save your checkout. Make sure your profile name is set correctly.",
        variant: "destructive",
      });
    },
  });

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const score = calcScore(form);
  const maxScore = calcMaxScore(form);
  const status = calcStatus(score, form);

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto mt-20 text-center space-y-4">
        <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto" />
        <h2 className="text-2xl font-black">Checkout Saved!</h2>
        <p className="text-slate-500">Score: <strong>{score}</strong> &mdash; Status: <strong>{status}</strong></p>
        <Button variant="outline" onClick={() => navigate("/")}>Back to Dashboard</Button>
        <Button onClick={() => { setSubmitted(false); setForm(EMPTY_FORM); setEditingId(null); }}>
          Submit Another
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16">
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <ClipboardList className="w-8 h-8" />
          <div>
            <h1 className="text-2xl font-black">Daily End-of-Day Checkout</h1>
            <p className="text-slate-300 text-sm">Fill out before you leave for the day.</p>
          </div>
        </div>
      </div>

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
                    className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-black flex items-center justify-between text-left"
                  >
                    <span className={form.salesperson ? "text-slate-900 font-semibold" : "text-slate-400"}>
                      {form.salesperson || "-- Select name --"}
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </button>
                </DrawerTrigger>
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>Select Salesperson</DrawerTitle>
                  </DrawerHeader>
                  <div className="px-4 pb-8 space-y-1" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 2rem)" }}>
                    {SALESPEOPLE.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => { set("salesperson", p); setDrawerOpen(false); }}
                        className={`w-full text-left px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                          form.salesperson === p
                            ? "bg-black text-white"
                            : "bg-slate-50 text-slate-700 hover:bg-slate-100"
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
                {form.salesperson || repName || "Loading..."}
              </div>
            )}
          </div>
          <div>
            <Label>Date</Label>
            <Input
              type="date"
              className="mt-1"
              value={form.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </div>
          {editingId && (
            <div className="text-xs text-amber-600 font-semibold bg-amber-50 rounded-lg p-2 border border-amber-200">
              Editing existing submission for {form.salesperson} on {form.date}
            </div>
          )}
        </CardContent>
      </Card>

      {(!!effectiveSalesperson || !isAdmin) && (
        <>
          <Card>
            <CardHeader><CardTitle>Today's Numbers</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label>Calls Made</Label>
                <Input
                  type="number"
                  min="0"
                  className="mt-1"
                  placeholder="0"
                  value={form.callsMade}
                  onChange={(e) => set("callsMade", e.target.value)}
                />
              </div>
              <div>
                <Label>Test Drives</Label>
                <Input
                  type="number"
                  min="0"
                  className="mt-1"
                  placeholder="0"
                  value={form.testDrives}
                  onChange={(e) => set("testDrives", e.target.value)}
                />
              </div>
              <div>
                <Label>Appts Booked</Label>
                <Input
                  type="number"
                  min="0"
                  className="mt-1"
                  placeholder="0"
                  value={form.appointmentsBooked}
                  onChange={(e) => set("appointmentsBooked", e.target.value)}
                />
              </div>
              <div>
                <Label>Fresh Customers</Label>
                <Input
                  type="number"
                  min="0"
                  className="mt-1"
                  placeholder="0"
                  value={form.freshCustomers}
                  onChange={(e) => set("freshCustomers", e.target.value)}
                />
              </div>
              <div>
                <Label>Daily Sales Goal</Label>
                <Input
                  type="number"
                  min="0"
                  className="mt-1"
                  placeholder="e.g. 2"
                  value={form.dailySalesGoal}
                  onChange={(e) => set("dailySalesGoal", e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>End-of-Day Checklist</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <YesNo field="tasksCompleted" label="All tasks completed" form={form} set={set} />
              <YesNo field="hotCustomersFollowedUp" label="All hot customers followed up with" form={form} set={set} />
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-sm font-medium mb-2 text-slate-900">Internet lead log updated</div>
                <div className="flex gap-2">
                  {["Yes", "No", "N/A"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => set("internetLeadLogUpdated", opt)}
                      className={`flex-1 py-1.5 rounded-lg text-sm font-bold border-2 transition-all ${
                        form.internetLeadLogUpdated === opt
                          ? opt === "Yes" ? "bg-green-600 text-white border-green-600"
                            : opt === "No" ? "bg-red-500 text-white border-red-500"
                            : "bg-slate-500 text-white border-slate-500"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
              <YesNo field="tomorrowsDeliveriesChecked" label="Tomorrow's deliveries checked and inspected" form={form} set={set} />
              <YesNo field="appointmentsBookedInMarket" label="Appointments booked in Market" form={form} set={set} />
              <YesNo field="vehiclesParked" label="Vehicles parked from today" form={form} set={set} />
              <YesNo field="soldCarToday" label="Sold a car today" form={form} set={set} />

              {form.soldCarToday && (
                <div className="ml-2 p-4 rounded-xl border-2 border-green-200 bg-green-50 space-y-3">
                  <div className="flex items-center gap-2 text-green-800 font-bold text-sm">
                    <Car className="w-4 h-4" />
                    Log this sale for Commissions
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Sale Type</div>
                    <div className="flex gap-2">
                      {["New", "Used"].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSaleDetails((s) => ({ ...s, saleType: t }))}
                          className={`flex-1 py-2 rounded-lg text-sm font-bold border-2 transition-all ${
                            saleDetails.saleType === t
                              ? "bg-black text-white border-black"
                              : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500 uppercase">Bonuses</div>
                    {[
                      { key: "isServiceDrive", label: "Service Drive sale (+$200)" },
                      { key: "isBuyIn", label: "Prospected Buy-In (+$500)" },
                    ].map(({ key, label }) => (
                      <label key={key} className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={saleDetails[key]}
                          onChange={(e) => setSaleDetails((s) => ({ ...s, [key]: e.target.checked }))}
                          className="w-4 h-4 rounded"
                        />
                        <span className="text-sm text-slate-700">{label}</span>
                      </label>
                    ))}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Sale Notes (optional)</div>
                    <textarea
                      className="w-full border rounded-lg px-3 py-2 text-sm h-14 resize-none bg-white"
                      placeholder="e.g. CR-V lease, trade-in involved..."
                      value={saleDetails.notes}
                      onChange={(e) => setSaleDetails((s) => ({ ...s, notes: e.target.value }))}
                    />
                  </div>
                </div>
              )}

              <YesNo field="managerHelpNeeded" label="I need manager help" form={form} set={set} />
            </CardContent>
          </Card>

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
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Notes and Plans</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Objections / Roadblocks</Label>
                <Textarea
                  className="mt-1"
                  placeholder="Any deals stuck? Objections you ran into today?"
                  value={form.objections}
                  onChange={(e) => set("objections", e.target.value)}
                />
              </div>
              <div>
                <Label>Notes for Manager</Label>
                <Textarea
                  className="mt-1"
                  placeholder="Anything a manager should know?"
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                />
              </div>
              <div>
                <Label>What is your first move tomorrow?</Label>
                <Textarea
                  className="mt-1"
                  placeholder="Example: Call back Mike on the CR-V, confirm Sarah's 10:15 appointment..."
                  value={form.tomorrowAttackPlan}
                  onChange={(e) => set("tomorrowAttackPlan", e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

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
            disabled={save.isPending || !form.productiveRating || !effectiveSalesperson}
          >
            {save.isPending ? "Saving..." : editingId ? "Update Submission" : "Submit Checkout"}
          </Button>
        </>
      )}
    </div>
  );
}