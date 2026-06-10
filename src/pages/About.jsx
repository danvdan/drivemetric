import { Link } from "react-router-dom";
import { ClipboardCheck, Users, TrendingUp, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function About() {
  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-12">
      <div className="bg-black text-white rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-4">
          <ClipboardCheck className="w-9 h-9" />
          <h1 className="text-3xl font-black">About DailyCheckout</h1>
        </div>
        <p className="text-slate-300 text-base leading-relaxed">
          Built for automotive sales teams who want to stay accountable, track progress, and close more deals every single day.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-4 text-slate-700 leading-relaxed text-[15px]">
          <p>
            <strong>DailyCheckout</strong> is an end-of-day accountability and performance tracking platform designed specifically for car dealership sales teams. Every salesperson completes a short daily checkout form before they leave for the day — logging their calls made, appointments booked, test drives, fresh customers, and whether they sold a car. The system automatically calculates a daily score and assigns a colour status so managers can see at a glance who is crushing it and who might need support.
          </p>
          <p>
            The platform is built for <strong>salespeople and sales managers</strong> at new and used car dealerships. Reps get their own personal dashboard showing their history, scores, commissions, and trends. Managers get a bird's-eye view of the whole team — daily rosters, weekly leaderboards, follow-up alerts for missing submissions, and coaching insights.
          </p>
          <p>
            The <strong>Commissions</strong> module tracks new and used car sales throughout the month, calculates earnings against individual pay plans, and fires a celebration when a rep hits their monthly goal. The <strong>AI Coach</strong> tab surfaces patterns and personalised coaching tips based on each rep's recent submission history.
          </p>
          <p>
            DailyCheckout is built and maintained by the dealership management team to keep the sales floor running at its best — promoting daily habits, data-driven coaching, and healthy competition.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: Users, title: "Team Accountability", desc: "Every rep checked in daily — no one falls through the cracks." },
          { icon: TrendingUp, title: "Performance Tracking", desc: "Scores, trends, and weekly leaderboards keep momentum high." },
          { icon: Target, title: "Goal-Driven Culture", desc: "Sales goals, commissions, and bonuses all in one place." },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="bg-white border rounded-xl p-5">
            <Icon className="w-6 h-6 mb-3 text-slate-700" />
            <div className="font-bold text-sm mb-1">{title}</div>
            <div className="text-slate-500 text-sm">{desc}</div>
          </div>
        ))}
      </div>

      <div className="text-center text-sm text-slate-400">
        Questions?{" "}
        <Link to="/contact" className="underline text-slate-700 font-semibold">
          Contact us
        </Link>
      </div>
    </div>
  );
}