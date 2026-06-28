import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PaceSpeedometer({ unitsSold = 0, monthlyGoal = 12, daysElapsed = 1, totalDays = 30 }) {
  const projected = daysElapsed > 0 ? Math.round((unitsSold / daysElapsed) * totalDays) : 0;
  const pacePct = monthlyGoal > 0 ? Math.round((projected / monthlyGoal) * 100) : 0;
  const clampedPct = Math.min(150, Math.max(0, pacePct));

  // SVG arc math
  const r = 80;
  const circumference = Math.PI * r; // semicircle ≈ 251
  const progressLength = (clampedPct / 150) * circumference;
  const needleAngle = (clampedPct / 150) * 180 - 90;

  let paceColor, paceBg, paceLabel, paceEmoji;
  if (pacePct >= 130) {
    paceColor = "#22c55e"; paceBg = "from-green-500 to-emerald-400"; paceLabel = "FLOORING IT!"; paceEmoji = "🏎️";
  } else if (pacePct >= 100) {
    paceColor = "#16a34a"; paceBg = "from-green-500 to-teal-400"; paceLabel = "CRUISING!"; paceEmoji = "🚗";
  } else if (pacePct >= 75) {
    paceColor = "#f59e0b"; paceBg = "from-amber-500 to-yellow-400"; paceLabel = "PICK UP SPEED!"; paceEmoji = "⚡";
  } else if (pacePct >= 50) {
    paceColor = "#f97316"; paceBg = "from-orange-500 to-amber-400"; paceLabel = "STEP ON IT!"; paceEmoji = "🦶";
  } else {
    paceColor = "#ef4444"; paceBg = "from-red-500 to-orange-400"; paceLabel = "START YOUR ENGINES!"; paceEmoji = "🔑";
  }

  const goalPctOfMax = Math.min(100, (monthlyGoal > 0 ? (monthlyGoal / (monthlyGoal * 1.5)) * 100 : 67));
  const goalAngle = (goalPctOfMax / 100) * 180 - 90;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-1">
        <CardTitle className="text-base flex items-center gap-2">
          🦶 Gas Pedal
          <span className="ml-auto text-xs text-slate-400 font-medium">Day {daysElapsed} / {totalDays}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="relative flex flex-col items-center">
          <svg viewBox="0 0 200 120" className="w-full max-w-[260px]">
            {/* Background arc */}
            <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#e2e8f0" strokeWidth="14" strokeLinecap="round" />
            {/* Progress arc */}
            <motion.path
              d="M 20 100 A 80 80 0 0 1 180 100"
              fill="none"
              stroke={paceColor}
              strokeWidth="14"
              strokeLinecap="round"
              initial={{ strokeDasharray: `0 ${circumference}` }}
              animate={{ strokeDasharray: `${progressLength} ${circumference}` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              style={{ filter: `drop-shadow(0 0 6px ${paceColor}60)` }}
            />
            {/* Goal tick mark */}
            <g transform={`rotate(${goalAngle} 100 100)`}>
              <line x1="100" y1="22" x2="100" y2="14" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
            </g>
            {/* Needle */}
            <motion.g
              initial={{ rotate: -90 }}
              animate={{ rotate: needleAngle }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              style={{ transformOrigin: "100px 100px" }}
            >
              <line x1="100" y1="100" x2="100" y2="30" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
            </motion.g>
            <circle cx="100" cy="100" r="7" fill="#1e293b" />
            <circle cx="100" cy="100" r="3" fill="#fff" />
            {/* Center projected number */}
            <text x="100" y="80" textAnchor="middle" className="fill-slate-900" style={{ fontSize: "28px", fontWeight: 900 }}>
              {projected}
            </text>
            <text x="100" y="93" textAnchor="middle" className="fill-slate-400" style={{ fontSize: "9px", fontWeight: 600 }}>
              projected
            </text>
            {/* Labels */}
            <text x="20" y="115" textAnchor="middle" className="fill-slate-300" style={{ fontSize: "8px" }}>0</text>
            <text x="180" y="115" textAnchor="middle" className="fill-slate-300" style={{ fontSize: "8px" }}>150%</text>
          </svg>
          {/* Pace label */}
          <div className={`mt-1 px-4 py-1.5 rounded-full bg-gradient-to-r ${paceBg} text-white font-black text-sm`}>
            {paceEmoji} {paceLabel}
          </div>
          {/* Stats row */}
          <div className="flex items-center gap-6 mt-3 text-center">
            <div>
              <div className="text-xl font-black text-slate-900">{unitsSold}</div>
              <div className="text-xs text-slate-400 font-semibold">Sold</div>
            </div>
            <div className="w-px h-8 bg-slate-200" />
            <div>
              <div className="text-xl font-black text-slate-900">{monthlyGoal}</div>
              <div className="text-xs text-slate-400 font-semibold">Goal</div>
            </div>
            <div className="w-px h-8 bg-slate-200" />
            <div>
              <div className="text-xl font-black" style={{ color: paceColor }}>{pacePct}%</div>
              <div className="text-xs text-slate-400 font-semibold">Pace</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}