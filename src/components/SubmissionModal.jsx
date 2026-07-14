import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, Phone, Car, CalendarCheck, CheckCircle2, XCircle, Pencil, Trash2, MessageSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQueryClient } from "@tanstack/react-query";

function Row({ label, value }) {
  return (
    <div className="flex justify-between items-start py-2 border-b last:border-0">
      <span className="text-sm text-slate-500 font-medium">{label}</span>
      <span className="text-sm font-semibold text-right max-w-[60%]">{value}</span>
    </div>
  );
}

function Check({ label, value }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {value
        ? <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
        : <XCircle className="w-4 h-4 text-slate-300 shrink-0" />}
      <span className={value ? "text-slate-800 font-medium" : "text-slate-400"}>{label}</span>
    </div>
  );
}

function scoreBreakdown(s) {
  const items = [];
  if (s.tasksCompleted) items.push({ label: "Tasks completed", pts: 15 });
  if (s.hotCustomersFollowedUp) items.push({ label: "Hot customers followed up", pts: 15 });
  if (s.internetLeadLogUpdated === "Yes") items.push({ label: "Internet lead log updated", pts: 10 });
  else if (s.internetLeadLogUpdated === "N/A") items.push({ label: "Internet lead log (N/A — not applicable)", pts: null });
  if (s.tomorrowsDeliveriesChecked) items.push({ label: "Tomorrow's deliveries checked", pts: 10 });
  if (s.appointmentsBookedInMarket) items.push({ label: "Appointments booked in Market", pts: 10 });
  if (s.vehiclesParked) items.push({ label: "Vehicles parked", pts: 5 });
  const callPts = Math.round(Math.min(15, (Number(s.callsMade) || 0) * 1.5));
  if (callPts > 0) items.push({ label: `Calls made (${s.callsMade})`, pts: callPts });
  const drivePts = Math.min(10, (Number(s.testDrives) || 0) * 5);
  if (drivePts > 0) items.push({ label: `Test drives (${s.testDrives})`, pts: drivePts });
  const apptPts = Math.min(10, (Number(s.appointmentsBooked) || 0) * 5);
  if (apptPts > 0) items.push({ label: `Appointments booked (${s.appointmentsBooked})`, pts: apptPts });
  if (s.productiveRating === "YES") items.push({ label: "Productive day", pts: 5 });
  const maxScore = s.internetLeadLogUpdated === "N/A" ? 90 : 100;
  return { items, maxScore };
}

export default function SubmissionModal({ submission, onClose, onDelete }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reply, setReply] = useState(submission?.managerReply || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!submission) return null;

  const handleSaveReply = async () => {
    setSaving(true);
    await base44.entities.EndOfDaySubmission.update(submission.id, { managerReply: reply });
    queryClient.invalidateQueries({ queryKey: ["endOfDaySubmissions"] });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };
  const s = submission;
  const { items: breakdownItems, maxScore } = scoreBreakdown(s);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b sticky top-0 bg-white rounded-t-2xl">
          <div>
            <h2 className="text-xl font-black">{s.salesperson}</h2>
            <p className="text-sm text-slate-400">{s.date}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-sm font-bold ${
              s.status === "Green" ? "bg-green-100 text-green-800"
              : s.status === "Yellow" ? "bg-amber-100 text-amber-800"
              : "bg-red-100 text-red-800"
            }`}>{s.status}</span>
            <span className="text-2xl font-black">{s.score ?? "—"}</span>
            <Button variant="outline" size="sm" className="gap-1" onClick={() => { onClose(); navigate(`/submit?salesperson=${encodeURIComponent(s.salesperson)}&date=${s.date}`); }}>
              <Pencil className="w-3 h-3" /> Edit
            </Button>
            {!confirmDelete ? (
              <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-600" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            ) : (
              <div className="flex items-center gap-1">
                <span className="text-xs text-red-600 font-semibold">Delete?</span>
                <Button size="sm" variant="destructive" onClick={() => { onDelete(s.id); onClose(); }}>Yes</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>No</Button>
              </div>
            )}
            <Button variant="ghost" size="icon" onClick={onClose}><X className="w-5 h-5" /></Button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Numbers */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <Phone className="w-4 h-4 mx-auto text-slate-400 mb-1" />
              <div className="text-2xl font-black">{s.callsMade ?? 0}</div>
              <div className="text-xs text-slate-400">Calls</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <Car className="w-4 h-4 mx-auto text-slate-400 mb-1" />
              <div className="text-2xl font-black">{s.testDrives ?? 0}</div>
              <div className="text-xs text-slate-400">Test Drives</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <CalendarCheck className="w-4 h-4 mx-auto text-slate-400 mb-1" />
              <div className="text-2xl font-black">{s.appointmentsBooked ?? 0}</div>
              <div className="text-xs text-slate-400">Appointments</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <span className="text-slate-400 text-lg">🤝</span>
              <div className="text-2xl font-black">{s.freshCustomers ?? 0}</div>
              <div className="text-xs text-slate-400">Fresh Ups</div>
            </div>
          </div>

          {/* Checklist */}
          <Card>
            <CardContent className="pt-4 space-y-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-3">Checklist</p>
              <Check label="All tasks completed" value={s.tasksCompleted} />
              <Check label="Hot customers followed up" value={s.hotCustomersFollowedUp} />
              <div className="flex items-center gap-2 text-sm">
                <span className={`w-4 h-4 flex items-center justify-center rounded-full text-xs font-bold shrink-0 ${
                  s.internetLeadLogUpdated === "Yes" ? "bg-green-100 text-green-700"
                  : s.internetLeadLogUpdated === "No" ? "bg-red-100 text-red-700"
                  : "bg-slate-100 text-slate-500"
                }`}>{s.internetLeadLogUpdated === "Yes" ? "✓" : s.internetLeadLogUpdated === "No" ? "✗" : "–"}</span>
                <span className={s.internetLeadLogUpdated === "Yes" ? "text-slate-800 font-medium" : "text-slate-400"}>
                  Internet lead log updated {s.internetLeadLogUpdated === "N/A" ? <span className="text-slate-400">(N/A)</span> : ""}
                </span>
              </div>
              <Check label="Tomorrow's deliveries checked" value={s.tomorrowsDeliveriesChecked} />
              <Check label="Appointments booked in Market" value={s.appointmentsBookedInMarket} />
              <Check label="Vehicles parked" value={s.vehiclesParked} />
              <Check label="Sold a car today" value={s.soldCarToday} />
              <Check label="Needs manager help" value={s.managerHelpNeeded} />
            </CardContent>
          </Card>

          {/* Score Breakdown */}
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-3">Score Breakdown</p>
              {breakdownItems.length === 0 ? (
                <p className="text-sm text-slate-400">No points earned yet.</p>
              ) : (
                <div className="space-y-1">
                  {breakdownItems.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-slate-600">{item.label}</span>
                      {item.pts !== null
                        ? <span className="font-bold text-green-700">+{item.pts}</span>
                        : <span className="text-slate-400 text-xs">N/A</span>}
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-black border-t pt-2 mt-2">
                    <span>Total</span>
                    <span>{s.score ?? "—"} / {maxScore}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Details */}
          <Card>
            <CardContent className="pt-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-3">Details</p>
              <Row label="Day productive?" value={s.productiveRating || "—"} />
              {s.objections && <Row label="Objections / Roadblocks" value={s.objections} />}
              {s.notes && <Row label="Notes for Manager" value={s.notes} />}
              {s.tomorrowAttackPlan && <Row label="First move tomorrow" value={s.tomorrowAttackPlan} />}
            </CardContent>
          </Card>
          {/* Manager Reply */}
          <Card className="border-2 border-black">
            <CardContent className="pt-4" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                <MessageSquare className="w-3 h-3" /> Manager Reply
              </p>
              <textarea
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm h-20 resize-none focus:outline-none focus:ring-2 focus:ring-black"
                placeholder="Leave feedback for this rep... they'll see this on their dashboard."
                value={reply}
                onChange={(e) => setReply(e.target.value)}
              />
              <Button
                className="mt-2 w-full"
                size="sm"
                onClick={handleSaveReply}
                disabled={saving}
              >
                {saving ? "Saving..." : saved ? "✓ Saved!" : "Save Reply"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}