import { X, CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function BoolRow({ label, value }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-50 last:border-0">
      <span className="text-sm text-slate-600">{label}</span>
      {value
        ? <CheckCircle2 className="w-4 h-4 text-green-500" />
        : <XCircle className="w-4 h-4 text-slate-300" />
      }
    </div>
  );
}

export default function MySubmissionDetail({ submission: s, onClose }) {
  if (!s) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className={`p-5 rounded-t-2xl flex items-center justify-between ${
          s.status === "Green" ? "bg-green-600" : s.status === "Yellow" ? "bg-amber-500" : "bg-red-600"
        } text-white`}>
          <div>
            <div className="font-black text-lg">{s.date}</div>
            <div className="text-sm opacity-80">{s.score} pts · {s.status} · {s.productiveRating}</div>
          </div>
          <button onClick={onClose} className="opacity-70 hover:opacity-100 transition-opacity">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Numbers */}
          <Card>
            <CardHeader className="pb-2 pt-4 px-4"><CardTitle className="text-sm">Activity Numbers</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4 grid grid-cols-2 gap-3">
              <div className="text-center bg-slate-50 rounded-lg py-2">
                <div className="text-2xl font-black">{s.callsMade ?? 0}</div>
                <div className="text-xs text-slate-500">Calls Made</div>
              </div>
              <div className="text-center bg-slate-50 rounded-lg py-2">
                <div className="text-2xl font-black">{s.appointmentsBooked ?? 0}</div>
                <div className="text-xs text-slate-500">Appointments</div>
              </div>
              <div className="text-center bg-slate-50 rounded-lg py-2">
                <div className="text-2xl font-black">{s.testDrives ?? 0}</div>
                <div className="text-xs text-slate-500">Test Drives</div>
              </div>
              <div className="text-center bg-slate-50 rounded-lg py-2">
                <div className="text-2xl font-black">{s.freshCustomers ?? 0}</div>
                <div className="text-xs text-slate-500">Fresh Customers</div>
              </div>
            </CardContent>
          </Card>

          {/* Checklist */}
          <Card>
            <CardHeader className="pb-2 pt-4 px-4"><CardTitle className="text-sm">Daily Checklist</CardTitle></CardHeader>
            <CardContent className="px-4 pb-4">
              <BoolRow label="All tasks completed" value={s.tasksCompleted} />
              <BoolRow label="Hot customers followed up" value={s.hotCustomersFollowedUp} />
              <BoolRow label="Tomorrow's deliveries checked" value={s.tomorrowsDeliveriesChecked} />
              <BoolRow label="Appointments booked in Market" value={s.appointmentsBookedInMarket} />
              <BoolRow label="Vehicles parked" value={s.vehiclesParked} />
              <BoolRow label="Sold a car today" value={s.soldCarToday} />
              <div className="flex items-center justify-between py-1.5">
                <span className="text-sm text-slate-600">Internet lead log</span>
                <span className="text-sm font-semibold">{s.internetLeadLogUpdated ?? "—"}</span>
              </div>
            </CardContent>
          </Card>

          {/* Notes / Objections */}
          {(s.objections || s.notes) && (
            <Card>
              <CardContent className="px-4 py-4 space-y-3">
                {s.objections && (
                  <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Objections / Roadblocks</div>
                    <p className="text-sm text-slate-700">{s.objections}</p>
                  </div>
                )}
                {s.notes && (
                  <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Notes</div>
                    <p className="text-sm text-slate-700">{s.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {s.managerReply && (
            <Card className="border-2 border-black">
              <CardContent className="px-4 py-4">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">💬 Manager Reply</div>
                <p className="text-sm text-slate-800 font-medium">{s.managerReply}</p>
              </CardContent>
            </Card>
          )}

          <Button variant="outline" className="w-full" onClick={onClose}>Close</Button>
        </div>
        <div style={{ height: "env(safe-area-inset-bottom)" }} />
      </div>
    </div>
  );
}