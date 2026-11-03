import { Link } from "react-router-dom";
import { ClipboardCheck, Users, TrendingUp, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function About() {
  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-12">
      <div className="bg-black text-white rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-4">
          <ClipboardCheck className="w-9 h-9" />
          <h1 className="text-3xl font-black">About DriveMetric</h1>
        </div>
        <p className="text-slate-300 text-base leading-relaxed">
          The sales-floor operating system for teams that want clearer accountability, faster coaching, and a better next move.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-4 text-slate-700 leading-relaxed text-[15px]">
          <p>
            <strong>DriveMetric</strong> connects the daily sales rhythm: live activity, goals, commitments, end-of-day checkout, attack plans and manager coaching. Reps can see what matters now; managers can see where intervention is actually worth their time.
          </p>
          <p>
            The manager experience is designed around <strong>exceptions instead of report hunting</strong> — who needs help, who is winning, where activity is stale, what commitment is open, and what the highest-value coaching move is right now.
          </p>
          <p>
            For reps, DriveMetric keeps the first screen tight: <strong>Today's Move, Live Pulse, open commitments and checkout.</strong> AI coaching can use recent activity, objections, goals and prior commitments so tomorrow does not start from zero.
          </p>
          <p>
            Commissions, pay plans, attack-plan reviews and performance history live alongside the daily execution loop. The goal is simple: <strong>DriveMetric should feel smaller as it gets smarter.</strong>
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: Users, title: "Team Accountability", desc: "One operating rhythm for reps, managers and the dealership." },
          { icon: TrendingUp, title: "Live Performance", desc: "Activity, pace and results stay visible without report hunting." },
          { icon: Target, title: "Actionable Coaching", desc: "Turn numbers into a specific next move, commitment and follow-up." },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="bg-card border rounded-xl p-5">
            <Icon className="w-6 h-6 mb-3 text-slate-700" />
            <div className="font-bold text-sm mb-1">{title}</div>
            <div className="text-slate-500 text-sm">{desc}</div>
          </div>
        ))}
      </div>

      <div className="text-center text-sm text-slate-400">
        Questions?{" "}
        <Link to="/contact" className="underline text-slate-700 font-semibold">
          Open support
        </Link>
      </div>
    </div>
  );
}