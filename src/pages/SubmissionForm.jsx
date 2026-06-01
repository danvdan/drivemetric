import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle2,
  AlertTriangle,
  ClipboardCheck,
  Car,
  Phone,
  CalendarCheck
} from "lucide-react";
import { toast } from "sonner";

const SALESPEOPLE = [
  "CJ",
  "Ryan",
  "Kamal",
  "Mike",
  "Ghanim",
  "Emily",
  "Arkadii",
  "Keara",
  "Braiden"
];

function todayString() {
  return new Date().toISOString().split("T")[0];
}

function calculateScore(form) {
  let score = 0;

  const yesNoFields = [
    "tasksCompleted",
    "hotCustomersFollowedUp",
    "internetLeadLogUpdated",
    "tomorrowsDeliveriesChecked",
    "appointmentsBookedInMarket",
    "vehiclesParked"
  ];

  yesNoFields.forEach((field) => {
    if (form[field]) score += 10;
  });

  if (form.productiveRating === "YES") score += 15;
  if (form.productiveRating === "MEH") score += 7;

  if (Number(form.testDrives) > 0) score += 5;
  if (Number(form.callsMade) >= 20) score += 10;
  else if (Number(form.callsMade) >= 10) score += 5;

  if (Number(form.appointmentsBooked) > 0) score += 10;
  if (form.soldCarToday) score += 15;

  return Math.min(score, 100);
}

function getStatus(score, form) {
  if (
    !form.tasksCompleted ||
    !form.hotCustomersFollowedUp ||
    !form.internetLeadLogUpdated ||
    !form.vehiclesParked
  ) {
    return "Red";
  }

  if (score >= 80) return "Green";
  if (score >= 60) return "Yellow";
  return "Red";
}

const defaultForm = {
  salesperson: "",
  date: todayString(),
  tasksCompleted: false,
  hotCustomersFollowedUp: false,
  internetLeadLogUpdated: false,
  tomorrowsDeliveriesChecked: false,
  appointmentsBookedInMarket: false,
  productiveRating: "MEH",
  testDrives: 0,
  callsMade: 0,
  appointmentsBooked: 0,
  objections: "",
  vehiclesParked: false,
  soldCarToday: false,
  managerHelpNeeded: false,
  notes: "",
  tomorrowAttackPlan: ""
};

export default function SubmissionForm() {
  const queryClient = useQueryClient();

  const [form, setForm] = useState(defaultForm);

  const score = calculateScore(form);
  const status = getStatus(score, form);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!form.salesperson) {
        throw new Error("Please select your name.");
      }

      const payload = {
        ...form,
        testDrives: Number(form.testDrives) || 0,
        callsMade: Number(form.callsMade) || 0,
        appointmentsBooked: Number(form.appointmentsBooked) || 0,
        score,
        status
      };

      return await base44.entities.EndOfDaySubmission.create(payload);
    },
    onSuccess: () => {
      toast.success("End-of-day checkout submitted.");
      queryClient.invalidateQueries({ queryKey: ["submissions"] });
      setForm({ ...defaultForm, date: todayString() });
    },
    onError: (error) => {
      toast.error(error.message || "Could not submit checkout.");
    }
  });

  const yesNoButton = (field, label) => (
    <div className="flex items-center justify-between gap-3 border rounded-xl p-4 bg-white">
      <div className="font-medium text-slate-800">{label}</div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant={form[field] ? "default" : "outline"}
          onClick={() => updateField(field, true)}
        >
          Yes
        </Button>
        <Button
          type="button"
          variant={!form[field] ? "destructive" : "outline"}
          onClick={() => updateField(field, false)}
        >
          No
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-black text-white rounded-2xl p-6 shadow-lg">
          <div className="flex items-center gap-3">
            <ClipboardCheck className="w-8 h-8" />
            <div>
              <h1 className="text-3xl font-black tracking-tight">
                End-of-Day Checkout
              </h1>
              <p className="text-slate-300">
                Before you leave, close the loop. No loose ends. No mystery.
              </p>
            </div>
          </div>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Salesperson Info</CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-semibold">Name</label>
              <select
                className="w-full mt-1 border rounded-md p-2 bg-white"
                value={form.salesperson}
                onChange={(e) => updateField("salesperson", e.target.value)}
              >
                <option value="">Select your name</option>
                {SALESPEOPLE.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold">Date</label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => updateField("date", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2 shadow-md">
            <CardHeader>
              <CardTitle>Daily Closeout Checklist</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {yesNoButton("tasksCompleted", "1. Tasks are completed")}
              {yesNoButton("hotCustomersFollowedUp", "2. Hot customers followed up with")}
              {yesNoButton("internetLeadLogUpdated", "3. Internet lead log updated")}
              {yesNoButton("tomorrowsDeliveriesChecked", "4. Tomorrow's deliveries checked and inspected")}
              {yesNoButton("appointmentsBookedInMarket", "5. Appointments are booked in Market")}
              {yesNoButton("vehiclesParked", "6. Vehicles from today are parked")}
              {yesNoButton("soldCarToday", "7. Did you sell a car today?")}
              {yesNoButton("managerHelpNeeded", "8. Do you need manager help tomorrow?")}
            </CardContent>
          </Card>

          <Card className="shadow-md">
            <CardHeader>
              <CardTitle>{"Today's Score"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className={`rounded-2xl p-6 text-center ${
                  status === "Green"
                    ? "bg-green-100"
                    : status === "Yellow"
                    ? "bg-yellow-100"
                    : "bg-red-100"
                }`}
              >
                <div className="text-5xl font-black">{score}</div>
                <div className="text-sm font-bold uppercase tracking-wide">
                  {status} Day
                </div>
              </div>

              <div className="text-sm text-slate-600">
                <p><strong>Green:</strong> Clean closeout.</p>
                <p><strong>Yellow:</strong> Some coaching needed.</p>
                <p><strong>Red:</strong> Fix before leaving.</p>
              </div>

              {status === "Red" && (
                <div className="flex gap-2 text-red-700 text-sm font-semibold bg-red-50 border border-red-200 rounded-lg p-3">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  Something important is missing. Review before leaving.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Activity Numbers</CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-semibold flex items-center gap-2">
                <Car className="w-4 h-4" />
                Test Drives
              </label>
              <Input
                type="number"
                min="0"
                value={form.testDrives}
                onChange={(e) => updateField("testDrives", e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-semibold flex items-center gap-2">
                <Phone className="w-4 h-4" />
                Calls Made
              </label>
              <Input
                type="number"
                min="0"
                value={form.callsMade}
                onChange={(e) => updateField("callsMade", e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-semibold flex items-center gap-2">
                <CalendarCheck className="w-4 h-4" />
                Appointments Booked
              </label>
              <Input
                type="number"
                min="0"
                value={form.appointmentsBooked}
                onChange={(e) => updateField("appointmentsBooked", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Productivity Check</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-semibold">
                Was the day productive?
              </label>
              <div className="grid grid-cols-3 gap-3 mt-2">
                {["YES", "MEH", "NO"].map((rating) => (
                  <Button
                    key={rating}
                    type="button"
                    variant={form.productiveRating === rating ? "default" : "outline"}
                    onClick={() => updateField("productiveRating", rating)}
                  >
                    {rating}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold">
                What objections or roadblocks came up today?
              </label>
              <Textarea
                className="mt-1"
                placeholder="Example: Trade value, payment too high, wants to think about it, waiting on spouse, rate objection..."
                value={form.objections}
                onChange={(e) => updateField("objections", e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-semibold">{"Feedback / Notes"}</label>
              <Textarea
                className="mt-1"
                placeholder="Anything a manager should know before tomorrow?"
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-semibold">
                What is your first move tomorrow?
              </label>
              <Textarea
                className="mt-1"
                placeholder="Example: Call back Mike on the CR-V, confirm Sarah's 10:15 appointment, follow up with the Civic trade customer..."
                value={form.tomorrowAttackPlan}
                onChange={(e) => updateField("tomorrowAttackPlan", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Button
          size="lg"
          className="w-full text-lg font-black py-7"
          onClick={() => submitMutation.mutate()}
          disabled={submitMutation.isPending}
        >
          <CheckCircle2 className="w-5 h-5 mr-2" />
          {submitMutation.isPending ? "Submitting..." : "Submit End-of-Day Checkout"}
        </Button>

        <div className="text-center text-xs text-slate-500">
          Manager rule: if it is not submitted, the day is not closed.
        </div>
      </div>
    </div>
  );
}