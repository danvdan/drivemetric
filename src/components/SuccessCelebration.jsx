import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { base44 } from "@/api/base44Client";

const MILESTONE_CONFIG = {
  goal_crushed: {
    title: "GOAL CRUSHED!",
    icon: "👑",
    message: "You set the target and you beat it. That's what champions do. Now set a new one.",
    description: "crushed their monthly sales goal",
    gradient: "linear-gradient(90deg, #fbbf24, #f97316, #ef4444)",
    glow: "#fbbf24",
    glow2: "#f97316",
  },
  double_digits: {
    title: "DOUBLE DIGITS!",
    icon: "🔟",
    message: "Ten units. That's not luck — that's skill and grit. The board bonus is right there.",
    description: "hit double-digit monthly sales (10+ units)",
    gradient: "linear-gradient(90deg, #a855f7, #6366f1, #3b82f6)",
    glow: "#a855f7",
    glow2: "#6366f1",
  },
  five_alive: {
    title: "FIVE ALIVE!",
    icon: "🚀",
    message: "Halfway to double digits and building momentum. Nobody's catching you today.",
    description: "hit 5 monthly sales",
    gradient: "linear-gradient(90deg, #06b6d4, #0ea5e9, #3b82f6)",
    glow: "#06b6d4",
    glow2: "#0ea5e9",
  },
  hat_trick: {
    title: "HAT TRICK!",
    icon: "🎩",
    message: "Three down and you're just getting warmed up. The whole floor's on notice.",
    description: "completed a hat trick (3 monthly sales)",
    gradient: "linear-gradient(90deg, #fbbf24, #f59e0b, #f97316)",
    glow: "#fbbf24",
    glow2: "#f59e0b",
  },
  first_one_in: {
    title: "FIRST ONE'S IN!",
    icon: "🎯",
    message: "The first one's always the hardest. The floodgates are open now — keep the gas pedal down!",
    description: "got their first sale of the month",
    gradient: "linear-gradient(90deg, #22c55e, #10b981, #06b6d4)",
    glow: "#22c55e",
    glow2: "#10b981",
  },
  winning_the_day: {
    title: "WINNING THE DAY!",
    icon: "🏆",
    message: "80+ score today. You checked every box and then some. This is what excellence looks like.",
    description: "scored 80+ on their daily checkout",
    gradient: "linear-gradient(90deg, #fbbf24, #eab308, #f59e0b)",
    glow: "#fbbf24",
    glow2: "#eab308",
  },
  dialing: {
    title: "DIALING FOR DOLLARS!",
    icon: "📞",
    message: "10+ calls today. That's how pipelines get built. The sales are coming — keep dialing.",
    description: "made 10+ calls in a single day",
    gradient: "linear-gradient(90deg, #3b82f6, #6366f1, #8b5cf6)",
    glow: "#3b82f6",
    glow2: "#6366f1",
  },
  wheel_time: {
    title: "BUTTS IN SEATS!",
    icon: "🚗",
    message: "3+ test drives today. Every drive is a deal waiting to close. You're doing it right.",
    description: "did 3+ test drives in a single day",
    gradient: "linear-gradient(90deg, #06b6d4, #14b8a6, #22c55e)",
    glow: "#06b6d4",
    glow2: "#14b8a6",
  },
};

function launchCelebrationConfetti(colors) {
  const duration = 5000;
  const end = Date.now() + duration;
  (function frame() {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.7 },
      colors,
      shapes: ["star"],
      scalar: 1.1,
      gravity: 0.8,
    });
    confetti({
      particleCount: 4,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.7 },
      colors,
      shapes: ["star"],
      scalar: 1.1,
      gravity: 0.8,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
  setTimeout(() => {
    confetti({
      particleCount: 200,
      spread: 120,
      origin: { y: 0.5 },
      colors,
      shapes: ["star", "circle"],
      scalar: 1.3,
      ticks: 500,
    });
  }, 300);
}

export default function SuccessCelebration({ rep, milestoneKey, stats = {}, onClose }) {
  const config = MILESTONE_CONFIG[milestoneKey] || MILESTONE_CONFIG.first_one_in;
  const [aiMessage, setAiMessage] = useState(null);
  const [messageLoading, setMessageLoading] = useState(true);

  useEffect(() => {
    launchCelebrationConfetti([config.glow, config.glow2, "#ffffff", "#fbbf24"]);
    const timer = setTimeout(onClose, 9000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const milestoneDesc = config.description || "hit a sales milestone";
    const monthlyGoal = stats.monthlyGoal;
    const prompt = `You are a high-energy, no-nonsense car dealership sales coach. Salesperson "${rep}" just ${milestoneDesc}.

Their actual stats:
- Calls today: ${stats.calls ?? 0}
- Test drives today: ${stats.testDrives ?? 0}
- Sales this month: ${stats.sales ?? 0}
${monthlyGoal ? `- Monthly goal: ${monthlyGoal} units\n- Progress: ${stats.sales ?? 0}/${monthlyGoal}` : ""}

Write ONE short, punchy, motivational message (1-2 sentences, max 25 words) that:
- Celebrates THIS specific win in a fresh, creative way
- Addresses ${rep} by first name
- References their actual numbers where it lands naturally
- Feels like a coach hyping up their player — energetic, confident, a little swagger
- Varies tone/style each time (don't always use the same structure)
- No emojis, no quotation marks, no hashtags

Just the raw message text. Nothing else.`;

    let cancelled = false;
    base44.integrations.Core.InvokeLLM({ prompt })
      .then((res) => {
        if (cancelled) return;
        const text = typeof res === "string" ? res.trim() : (res?.message?.trim?.() || "");
        setAiMessage(text || config.message);
        setMessageLoading(false);
      })
      .catch((e) => {
        console.error("AI celebration message error:", e);
        if (cancelled) return;
        setAiMessage(config.message);
        setMessageLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const statCards = [
    { label: "Calls", value: stats.calls ?? 0 },
    { label: "Test Drives", value: stats.testDrives ?? 0 },
    { label: "Sales", value: stats.sales ?? 0 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center cursor-pointer p-4"
      style={{ background: "rgba(5,5,15,0.93)" }}
      onClick={onClose}
    >
      {/* Animated background glows */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full"
          style={{ background: `radial-gradient(circle, ${config.glow}30 0%, transparent 70%)` }}
          animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full"
          style={{ background: `radial-gradient(circle, ${config.glow2}25 0%, transparent 70%)` }}
          animate={{ scale: [1.3, 1, 1.3], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
      </div>

      {/* Main content card */}
      <motion.div
        initial={{ scale: 0.5, opacity: 0, y: 80 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", damping: 14, stiffness: 160 }}
        className="relative z-10 max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="rounded-3xl p-8 text-center"
          style={{
            background: "linear-gradient(135deg, rgba(15,15,30,0.95), rgba(10,10,25,0.98))",
            border: `1px solid ${config.glow}40`,
            backdropFilter: "blur(24px)",
            boxShadow: `0 0 80px ${config.glow}30, 0 0 160px ${config.glow2}20, inset 0 1px 0 rgba(255,255,255,0.08)`,
          }}
        >
          {/* Top glow line */}
          <div
            className="absolute top-0 left-1/4 right-1/4 h-px"
            style={{ background: `linear-gradient(90deg, transparent, ${config.glow}, transparent)` }}
          />

          {/* Icon */}
          <motion.div
            animate={{ rotate: [0, -12, 12, -8, 8, 0], scale: [1, 1.25, 1] }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="text-7xl mb-4 leading-none"
          >
            {config.icon}
          </motion.div>

          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="text-4xl font-black mb-2 tracking-tight"
            style={{
              background: config.gradient,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              filter: `drop-shadow(0 0 20px ${config.glow}50)`,
            }}
          >
            {config.title}
          </motion.div>

          {/* Rep name */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
            className="text-2xl font-black text-white mb-6"
          >
            {rep}
          </motion.div>

          {/* Stats grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
            className="grid grid-cols-3 gap-3 mb-6"
          >
            {statCards.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl p-3"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <div className="text-2xl font-black text-white">{stat.value}</div>
                <div className="text-xs text-slate-400 font-semibold mt-0.5">{stat.label}</div>
              </div>
            ))}
          </motion.div>

          {/* AI Motivational message */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.65 }}
            className="text-slate-300 text-sm font-medium mb-2 leading-relaxed min-h-[2.5rem] flex items-center justify-center"
          >
            {messageLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </span>
            ) : (
              aiMessage
            )}
          </motion.p>

          {/* AI badge */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: messageLoading ? 0 : 0.6 }}
            transition={{ delay: 0.65 }}
            className="flex items-center justify-center gap-1 mb-6"
          >
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">✨ AI Personalized</span>
          </motion.div>

          {/* Personal best badge */}
          {stats.beatingAverage && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.75 }}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 mb-6"
              style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.3)" }}
            >
              <span className="text-sm font-bold text-green-400">📈 Beating your 7-day average</span>
            </motion.div>
          )}

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85 }}
          >
            <button
              onClick={onClose}
              className="w-full text-lg font-black py-4 rounded-2xl text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: config.gradient, boxShadow: `0 8px 32px ${config.glow}40` }}
            >
              KEEP THE GAS PEDAL DOWN 🚀
            </button>
          </motion.div>

          <div className="text-xs text-slate-600 mt-4">tap anywhere to dismiss</div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export { MILESTONE_CONFIG };