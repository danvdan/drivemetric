import { useEffect } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";

const COLORS = ["#00ffff", "#7c3aed", "#fbbf24", "#ffffff", "#06b6d4", "#a855f7", "#f0abfc"];

function launchFireworks() {
  const duration = 4000;
  const end = Date.now() + duration;

  (function frame() {
    confetti({
      particleCount: 5,
      angle: 60,
      spread: 70,
      origin: { x: 0, y: 0.65 },
      colors: COLORS,
      shapes: ["star"],
      scalar: 1.2,
    });
    confetti({
      particleCount: 5,
      angle: 120,
      spread: 70,
      origin: { x: 1, y: 0.65 },
      colors: COLORS,
      shapes: ["star"],
      scalar: 1.2,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();

  // Big center burst
  setTimeout(() => {
    confetti({
      particleCount: 250,
      spread: 130,
      origin: { y: 0.45 },
      colors: COLORS,
      shapes: ["star", "circle"],
      scalar: 1.4,
      ticks: 400,
    });
  }, 350);

  // Second burst
  setTimeout(() => {
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { x: 0.25, y: 0.3 },
      colors: COLORS,
      shapes: ["star"],
      scalar: 1.1,
    });
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { x: 0.75, y: 0.3 },
      colors: COLORS,
      shapes: ["star"],
      scalar: 1.1,
    });
  }, 1200);
}

export default function GoalCelebration({ rep, onClose }) {
  useEffect(() => {
    launchFireworks();
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center cursor-pointer"
      style={{ background: "rgba(0,0,0,0.88)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.4, opacity: 0, y: 60 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: "spring", damping: 14, stiffness: 180 }}
        className="text-center px-10 py-12 rounded-3xl relative max-w-sm mx-4"
        style={{
          background: "linear-gradient(135deg, rgba(124,58,237,0.25), rgba(6,182,212,0.2))",
          border: "1px solid rgba(6,182,212,0.4)",
          backdropFilter: "blur(24px)",
          boxShadow: "0 0 80px rgba(6,182,212,0.25), 0 0 160px rgba(124,58,237,0.15), inset 0 1px 0 rgba(255,255,255,0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow ring */}
        <div className="absolute inset-0 rounded-3xl pointer-events-none" style={{
          background: "radial-gradient(ellipse at 50% 0%, rgba(6,182,212,0.15) 0%, transparent 60%)"
        }} />

        <motion.div
          animate={{ rotate: [0, -12, 12, -8, 8, 0], scale: [1, 1.15, 1] }}
          transition={{ delay: 0.2, duration: 0.7 }}
          className="text-8xl mb-5 leading-none"
        >
          🏆
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <div
            className="text-5xl font-black text-white mb-3 tracking-tight"
            style={{ textShadow: "0 0 40px rgba(6,182,212,0.9), 0 0 80px rgba(6,182,212,0.4)" }}
          >
            GOAL HIT!
          </div>

          <div
            className="text-3xl font-black mb-2"
            style={{
              background: "linear-gradient(90deg, #00ffff, #a855f7, #fbbf24)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {rep}
          </div>

          <div className="text-slate-400 text-sm mt-3 font-medium">
            crushed the monthly target 🔥
          </div>

          <div className="text-xs text-slate-600 mt-5">tap anywhere to dismiss</div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}