import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PaceSpeedometer({ unitsSold = 0, monthlyGoal = 12, daysElapsed = 1, totalDays = 30 }) {
  const projected = daysElapsed > 0 ? Math.round((unitsSold / daysElapsed) * totalDays) : 0;
  const pacePct = monthlyGoal > 0 ? Math.round((projected / monthlyGoal) * 100) : 0;
  const clampedPct = Math.min(150, Math.max(0, pacePct));

  // Gauge geometry
  const cx = 100;
  const cy = 95;
  const r = 72;
  const circumference = Math.PI * r;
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

  // Generate tick marks around the gauge
  const ticks = [];
  for (let i = 0; i <= 15; i++) {
    const tickAngle = (i / 15) * 180 - 90;
    const isMajor = i % 3 === 0;
    const innerR = isMajor ? r - 14 : r - 10;
    const outerR = r - 4;
    const rad = (tickAngle - 90) * Math.PI / 180;
    ticks.push({
      x1: cx + innerR * Math.cos(rad),
      y1: cy + innerR * Math.sin(rad),
      x2: cx + outerR * Math.cos(rad),
      y2: cy + outerR * Math.sin(rad),
      isMajor,
    });
  }

  const gradId = `pace-grad-${paceColor.replace('#', '')}`;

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
          <svg viewBox="0 0 200 140" className="w-full max-w-[280px]">
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={paceColor} stopOpacity="0.5" />
                <stop offset="100%" stopColor={paceColor} stopOpacity="1" />
              </linearGradient>
            </defs>

            {/* Tick marks */}
            {ticks.map((t, i) => (
              <line
                key={i}
                x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
                stroke={t.isMajor ? "#94a3b8" : "#cbd5e1"}
                strokeWidth={t.isMajor ? 2 : 1}
                strokeLinecap="round"
              />
            ))}

            {/* Background arc */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none" stroke="#e2e8f0" strokeWidth="10" strokeLinecap="round"
            />
            {/* Progress arc with gradient */}
            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${progressLength} ${circumference}`}
              style={{ transition: "stroke-dasharray 0.8s ease-out" }}
            />

            {/* Goal tick */}
            <g transform={`rotate(${goalAngle} ${cx} ${cy})`}>
              <line x1={cx} y1={cy - r + 2} x2={cx} y2={cy - r - 6} stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
            </g>

            {/* Needle */}
            <g transform={`rotate(${needleAngle} ${cx} ${cy})`}>
              <line x1={cx} y1={cy} x2={cx} y2={cy - r + 14} stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
              <polygon points={`${cx-3},${cy-r+16} ${cx+3},${cy-r+16} ${cx},${cy-r+8}`} fill="#0f172a" />
            </g>

            {/* Hub */}
            <circle cx={cx} cy={cy} r="7" fill="#0f172a" />
            <circle cx={cx} cy={cy} r="3" fill="#fff" />

            {/* Center text */}
            <text x={cx} y={cy - 22} textAnchor="middle" fill="#0f172a" style={{ fontSize: "28px", fontWeight: 900 }}>
              {projected}
            </text>
            <text x={cx} y={cy - 10} textAnchor="middle" fill="#94a3b8" style={{ fontSize: "7px", fontWeight: 700, letterSpacing: "1px" }}>
              PROJECTED
            </text>

            {/* Edge labels */}
            <text x={cx - r + 4} y={cy + 20} textAnchor="middle" fill="#94a3b8" style={{ fontSize: "8px", fontWeight: 600 }}>0</text>
            <text x={cx + r - 4} y={cy + 20} textAnchor="middle" fill="#94a3b8" style={{ fontSize: "8px", fontWeight: 600 }}>150%</text>
          </svg>

          {/* Pace label badge */}
          <div className={`-mt-2 px-5 py-2 rounded-full bg-gradient-to-r ${paceBg} text-white font-black text-sm shadow-lg`}>
            {paceEmoji} {paceLabel}
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-6 mt-4 text-center">
            <div>
              <div className="text-2xl font-black text-slate-900">{unitsSold}</div>
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Sold</div>
            </div>
            <div className="w-px h-10 bg-slate-200" />
            <div>
              <div className="text-2xl font-black text-slate-900">{monthlyGoal}</div>
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Goal</div>
            </div>
            <div className="w-px h-10 bg-slate-200" />
            <div>
              <div className="text-2xl font-black" style={{ color: paceColor }}>{pacePct}%</div>
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Pace</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}