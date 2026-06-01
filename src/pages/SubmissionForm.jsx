import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import ChecklistItem from "../components/ChecklistItem";
import StatusBadge from "../components/StatusBadge";
import ScoreDisplay from "../components/ScoreDisplay";
import { ArrowLeft, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";

function calculateScore(form) {
  let score = 0;
  const checks = [
    "tasksCompleted", "hotCustomersFollowedUp", "internetLeadLogUpdated",
    "tomorrowsDeliveriesChecked", "appointmentsBookedInMarket", "vehiclesParked"
  ];
  checks.forEach(k => { if (form[k]) score += 10; });
  if (form.soldCarToday) score += 15;
  if (form.productiveRating === "YES") score += 15;
  else if (form.productiveRating === "MEH") score += 5;
  if ((form.testDrives || 0) >= 1) score += 5;
  if ((form.callsMade || 0) >= 5) score += 5;
  if ((form.appointmentsBooked || 0) >= 1) score += 5;
  return Math.min(100, score);
}

function getStatus(score) {
  if (score >= 70) return "Green";
  if (score >= 40) return "Yellow";
  return "Red";
}

const defaultForm = {
  salesperson: "",
  date: new Date().toISOString().split("T")[0],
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
};

export default function SubmissionForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;
  const queryClient = useQueryClient();
  const [form, setForm] = useState(defaultForm);

  const { data: existing, isLoading: loadingExisting } = useQuery({
    queryKey: ["submission", id],
    queryFn: () => base44.entities.EndOfDaySubmission.get(id),
    enabled: isEdit,
  });

  useEffect(() => {
    if (existing) {
      setForm({
        ...defaultForm,
        ...existing,
      });
    }
  }, [existing]);

  useEffect(() => {
    if (!isEdit) {
      base44.auth.me().then(user => {
        if (user?.full_name) setForm(f => ({ ...f, salesperson: f.salesperson || user.full_name }));
      });
    }
  }, [isEdit]);

  const score = calculateScore(form);
  const status = getStatus(score);

  const saveMutation = useMutation({
    mutationFn: (data) =>
      isEdit
        ? base44.entities.EndOfDaySubmission.update(id, data)
        : base44.entities.EndOfDaySubmission.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["submissions"] });
      queryClient.invalidateQueries({ queryKey: ["submission", id] });
      toast.success(isEdit ? "Submission updated!" : "Day locked in!");
      navigate("/submissions");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.salesperson.trim()) {
      toast.error("Please enter your name");
      return;
    }
    saveMutation.mutate({ ...form, score, status });
  };

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  if (loadingExisting) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-1 transition-colors">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <h1 className="font-heading text-2xl font-bold">
            {isEdit ? "Edit Submission" : "End of Day Checkout"}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isEdit ? "Update your daily report" : "Complete your daily checkout to wrap up the day"}
          </p>
        </div>
        <div className="flex flex-col items-center gap-1">
          <ScoreDisplay score={score} size="lg" />
          <StatusBadge status={status} size="lg" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{"Who & When"}</CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="salesperson">Your Name</Label>
            <Input id="salesperson" value={form.salesperson} onChange={e => set("salesperson", e.target.value)} placeholder="Enter your name" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input id="date" type="date" value={form.date} onChange={e => set("date", e.target.value)} required />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daily Checklist</CardTitle>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-3">
          <ChecklistItem id="tasksCompleted" label="All tasks completed" checked={form.tasksCompleted} onCheckedChange={v => set("tasksCompleted", v)} />
          <ChecklistItem id="hotCustomersFollowedUp" label="Hot customers followed up" checked={form.hotCustomersFollowedUp} onCheckedChange={v => set("hotCustomersFollowedUp", v)} />
          <ChecklistItem id="internetLeadLogUpdated" label="Internet lead log updated" checked={form.internetLeadLogUpdated} onCheckedChange={v => set("internetLeadLogUpdated", v)} />
          <ChecklistItem id="tomorrowsDeliveriesChecked" label="Tomorrow's deliveries checked" checked={form.tomorrowsDeliveriesChecked} onCheckedChange={v => set("tomorrowsDeliveriesChecked", v)} />
          <ChecklistItem id="appointmentsBookedInMarket" label="Appointments booked in Market" checked={form.appointmentsBookedInMarket} onCheckedChange={v => set("appointmentsBookedInMarket", v)} />
          <ChecklistItem id="vehiclesParked" label="Vehicles parked" checked={form.vehiclesParked} onCheckedChange={v => set("vehiclesParked", v)} />
          <ChecklistItem id="soldCarToday" label="Sold a car today" checked={form.soldCarToday} onCheckedChange={v => set("soldCarToday", v)} />
          <ChecklistItem id="managerHelpNeeded" label="Need manager help" checked={form.managerHelpNeeded} onCheckedChange={v => set("managerHelpNeeded", v)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Was today productive?</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup value={form.productiveRating} onValueChange={v => set("productiveRating", v)} className="flex gap-4">
            {[
              { value: "YES", label: "Yes!", style: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" },
              { value: "MEH", label: "Meh", style: "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-400" },
              { value: "NO", label: "No", style: "border-red-300 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-950/40 dark:text-red-400" },
            ].map(opt => (
              <Label
                key={opt.value}
                htmlFor={`prod-${opt.value}`}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 cursor-pointer transition-all ${
                  form.productiveRating === opt.value ? opt.style + " ring-2 ring-offset-2 ring-current" : "border-border hover:border-muted-foreground/30"
                }`}
              >
                <RadioGroupItem value={opt.value} id={`prod-${opt.value}`} className="sr-only" />
                <span className="font-medium text-sm">{opt.label}</span>
              </Label>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Activity Numbers</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="testDrives">Test Drives</Label>
            <Input id="testDrives" type="number" min={0} value={form.testDrives} onChange={e => set("testDrives", parseInt(e.target.value) || 0)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="callsMade">Calls Made</Label>
            <Input id="callsMade" type="number" min={0} value={form.callsMade} onChange={e => set("callsMade", parseInt(e.target.value) || 0)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="appointmentsBooked">Appts Booked</Label>
            <Input id="appointmentsBooked" type="number" min={0} value={form.appointmentsBooked} onChange={e => set("appointmentsBooked", parseInt(e.target.value) || 0)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{"Notes & Objections"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="objections">Objections or roadblocks</Label>
            <Textarea id="objections" value={form.objections} onChange={e => set("objections", e.target.value)} placeholder="Any roadblocks or customer objections today?" rows={3} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Additional notes</Label>
            <Textarea id="notes" value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Anything else to share?" rows={3} />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" size="lg" className="w-full gap-2 text-base" disabled={saveMutation.isPending}>
        {saveMutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        {isEdit ? "Update Submission" : "Check Out"}
      </Button>
    </form>
  );
}