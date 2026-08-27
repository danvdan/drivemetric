import { Trophy } from "lucide-react";

// Achievement badges earned from real, meaningful behaviors (not button presses).
const BADGES = [
  { key: "onFire", emoji: "🔥", label: "On Fire", desc: "Above sales pace", tone: "orange" },
  { key: "dialedIn", emoji: "☎️", label: "Dialed In", desc: "Call target hit", tone: "blue" },
  { key: "apptHunter", emoji: "🎯", label: "Appt Hunter", desc: "Appt goal hit", tone: "emerald" },
  { key: "wheelTime", emoji: "🚗", label: "Wheel Time", desc: "Test drive goal hit", tone: "indigo" },
  { key: "cleanSweep", emoji: "✅", label: "Clean Sweep", desc: "Full checkout standards", tone: "green" },
  { key: "attackMode", emoji: "⚡", label: "Attack Mode", desc: "Plan target done", tone: "amber" },
  { key: "goalCrusher", emoji: "🏆", label: "Goal Crusher", desc: "Monthly goal hit", tone: "yellow" },
];

const TONE = {
  orange: "border-orange-300 bg-orange-50 text-orange-700",
  blue: "border-blue-300 bg-blue-50 text-blue-700",
  emerald: "border-emerald-300 bg-emerald-50 text-emerald-700",
  indigo: "border-indigo-300 bg-indigo-50 text-indigo-700",
  green: "border-green-300 bg-green-50 text-green-700",
  amber: "border-amber-300 bg-amber-50 text-amber-700",
  yellow: "border-yellow-300 bg-yellow-50 text-yellow-700",
};

export default function Achievements({ data }) {
  const earned = {
    onFire: (data?.pacePct ?? 0) >= 110,
    dialedIn: data?.callGoal > 0 && data?.callsToday >= data?.callGoal,
    apptHunter: data?.apptGoal > 0 && data?.apptsToday >= data?.apptGoal,
    wheelTime: data?.driveGoal > 0 && data?.drivesToday >= data?.driveGoal,
    cleanSweep: !!data?.cleanSweep,
    attackMode: !!data?.attackMode,
    goalCrusher: data?.goal > 0 && data?.units >= data?.goal,
  };
  const earnedCount = Object.values(earned).filter(Boolean).length;

  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <Trophy className="w-5 h-5 text-amber-500" />
        <h2 className="text-sm font-black text-slate-700 uppercase tracking-wide">Achievements</h2>
        <span className="text-[11px] text-slate-400 font-bold">· {earnedCount}/{BADGES.length} earned</span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {BADGES.map(b => {
          const isEarned = earned[b.key];
          return (
            <div
              key={b.key}
              title={b.desc}
              className={`rounded-xl border p-2.5 text-center transition-all ${isEarned ? TONE[b.tone] : "border-slate-200 bg-slate-50 opacity-40 grayscale"}`}
            >
              <div className={`text-xl leading-none ${isEarned ? "" : "opacity-50"}`}>{b.emoji}</div>
              <div className={`text-[10px] font-black mt-1 leading-tight ${isEarned ? "" : "text-slate-400"}`}>{b.label}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}