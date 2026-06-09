import { useNavigate } from "react-router-dom";
import { Phone, ClipboardList, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function FollowUpList({ salespeople, submissions, daysOff, selectedDate }) {
  const navigate = useNavigate();

  const submittedNames = new Set(submissions.map((s) => s.salesperson));
  const missing = salespeople.filter((name) => !submittedNames.has(name) && !daysOff.has(name));

  if (missing.length === 0) return null;

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-orange-800 text-base">
          <AlertCircle className="w-5 h-5" />
          Follow Up Needed ({missing.length})
        </CardTitle>
        <p className="text-xs text-orange-600">These reps haven't submitted their end-of-day report yet.</p>
      </CardHeader>
      <CardContent className="space-y-2">
        {missing.map((name) => (
          <div key={name} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-orange-200">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center font-black text-orange-700 text-sm">
                {name[0]}
              </div>
              <span className="font-bold text-slate-800">{name}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(`/submit?salesperson=${encodeURIComponent(name)}&date=${selectedDate}`)}
                className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-black text-white hover:bg-slate-700 transition-colors"
              >
                <ClipboardList className="w-3 h-3" />
                Fill In
              </button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}