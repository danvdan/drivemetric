import { RefreshCw } from "lucide-react";

export default function PullToRefreshIndicator({ pullY, triggered }) {
  if (pullY <= 0) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 flex justify-center pointer-events-none"
      style={{ transform: `translateY(${pullY - 40}px)`, transition: pullY === 0 ? "transform 0.2s" : "none" }}
    >
      <div className={`w-10 h-10 rounded-full bg-white shadow-lg border flex items-center justify-center transition-colors ${triggered ? "border-black" : "border-slate-200"}`}>
        <RefreshCw
          className={`w-5 h-5 transition-all ${triggered ? "text-black" : "text-slate-400"}`}
          style={{ transform: `rotate(${(pullY / 72) * 180}deg)` }}
        />
      </div>
    </div>
  );
}