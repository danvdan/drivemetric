import { cn } from "@/lib/utils";

const statusConfig = {
  Green: {
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    text: "text-emerald-700 dark:text-emerald-400",
    ring: "ring-emerald-200 dark:ring-emerald-800",
    dot: "bg-emerald-500",
    glow: "shadow-emerald-200/50 dark:shadow-emerald-500/20",
  },
  Yellow: {
    bg: "bg-amber-50 dark:bg-amber-950/40",
    text: "text-amber-700 dark:text-amber-400",
    ring: "ring-amber-200 dark:ring-amber-800",
    dot: "bg-amber-500",
    glow: "shadow-amber-200/50 dark:shadow-amber-500/20",
  },
  Red: {
    bg: "bg-red-50 dark:bg-red-950/40",
    text: "text-red-700 dark:text-red-400",
    ring: "ring-red-200 dark:ring-red-800",
    dot: "bg-red-500",
    glow: "shadow-red-200/50 dark:shadow-red-500/20",
  },
};

export default function StatusBadge({ status, size = "sm" }) {
  const config = statusConfig[status] || statusConfig.Yellow;
  const isLarge = size === "lg";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full ring-1 font-medium shadow-md transition-all",
        config.bg, config.text, config.ring, config.glow,
        isLarge ? "px-3 py-1.5 text-sm" : "px-2.5 py-1 text-xs"
      )}
    >
      <span className={cn("rounded-full animate-pulse", config.dot, isLarge ? "h-2.5 w-2.5" : "h-2 w-2")} />
      {status}
    </span>
  );
}