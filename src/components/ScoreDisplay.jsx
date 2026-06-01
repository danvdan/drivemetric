import { cn } from "@/lib/utils";

export default function ScoreDisplay({ score, size = "md" }) {
  const pct = Math.min(100, Math.max(0, score || 0));
  const circumference = 2 * Math.PI * 36;
  const offset = circumference - (pct / 100) * circumference;

  const color =
    pct >= 70 ? "text-emerald-500 stroke-emerald-500" :
    pct >= 40 ? "text-amber-500 stroke-amber-500" :
    "text-red-500 stroke-red-500";

  const sizeClasses = size === "lg" ? "w-24 h-24" : size === "sm" ? "w-14 h-14" : "w-18 h-18";
  const fontSize = size === "lg" ? "text-2xl" : size === "sm" ? "text-xs" : "text-base";

  return (
    <div className={cn("relative inline-flex items-center justify-center", sizeClasses)}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r="36" fill="none" strokeWidth="6"
          className="stroke-muted" />
        <circle cx="40" cy="40" r="36" fill="none" strokeWidth="6"
          strokeLinecap="round"
          className={cn("transition-all duration-1000 ease-out", color)}
          style={{ strokeDasharray: circumference, strokeDashoffset: offset }}
        />
      </svg>
      <span className={cn("absolute font-bold", fontSize, color)}>
        {Math.round(pct)}
      </span>
    </div>
  );
}