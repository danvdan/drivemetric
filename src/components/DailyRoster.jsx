import { useNavigate } from "react-router-dom";
import { CheckCircle2, Clock, Pencil } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DailyRoster({ salespeople, submissions, daysOff, selectedDate, onToggleDayOff, onViewSubmission }) {
  const navigate = useNavigate();

  const subMap = {};
  submissions.forEach((s) => { subMap[s.salesperson?.trim().toLowerCase()] = s; });

  const findSub = (name) => {
    const key = name?.trim().toLowerCase();
    if (subMap[key]) return subMap[key];
    // Fallback: match by first name
    const firstName = name?.split(" ")[0]?.trim().toLowerCase();
    if (firstName && subMap[firstName]) return subMap[firstName];
    // Also check if any submission's first name matches this person's first name
    const match = submissions.find((s) => s.salesperson?.split(" ")[0]?.trim().toLowerCase() === firstName);
    return match || undefined;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Daily Roster — {selectedDate}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {salespeople.map((name) => {
          const sub = findSub(name);
          const isOff = daysOff.has(name);

          if (isOff) {
            return (
              <div key={name} className="flex items-center justify-between p-3 rounded-xl bg-slate-100 border border-slate-200">
                <div className="flex items-center gap-3">
                  <span className="text-lg">🏖️</span>
                  <span className="font-semibold text-slate-400 line-through">{name}</span>
                  <span className="text-xs text-slate-400 bg-slate-200 px-2 py-0.5 rounded-full">Day Off</span>
                </div>
                <button
                  onClick={() => onToggleDayOff(selectedDate, name)}
                  className="text-xs text-slate-400 hover:text-slate-600 underline"
                >
                  Undo
                </button>
              </div>
            );
          }

          if (sub) {
            return (
              <div
                key={name}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                onClick={() => onViewSubmission(sub)}
              >
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                  <span className="font-bold text-slate-800">{name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                    sub.status === "Green" ? "bg-green-100 text-green-800"
                    : sub.status === "Yellow" ? "bg-amber-100 text-amber-800"
                    : "bg-red-100 text-red-800"
                  }`}>{sub.status}</span>
                  <span className="text-xs text-slate-400 font-semibold">{sub.score ?? "—"} pts</span>
                  {sub.managerHelpNeeded && <span className="text-xs bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full">🚨 Help needed</span>}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/submit?salesperson=${encodeURIComponent(name)}&date=${selectedDate}`);
                  }}
                  className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 font-semibold px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <Pencil className="w-3 h-3" /> Edit
                </button>
              </div>
            );
          }

          // Missing
          return (
            <div key={name} className="flex items-center justify-between p-3 rounded-xl border border-red-200 bg-red-50">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-red-400 shrink-0" />
                <span className="font-semibold text-red-700">{name}</span>
                <span className="text-xs text-red-400 bg-red-100 px-2 py-0.5 rounded-full">Not submitted</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/submit?salesperson=${encodeURIComponent(name)}&date=${selectedDate}`)}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 font-semibold px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors border border-slate-200 bg-white"
                >
                  <Pencil className="w-3 h-3" /> Fill In
                </button>
                <button
                  onClick={() => onToggleDayOff(selectedDate, name)}
                  className="text-xs text-slate-400 hover:text-slate-600 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Mark as day off"
                >
                  🏖️ Day off?
                </button>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}