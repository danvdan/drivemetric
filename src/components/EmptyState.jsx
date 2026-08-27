// Reusable action-oriented empty state. Replaces bare "No data." messaging.
import { Sparkles } from "lucide-react";

export default function EmptyState({ icon: Icon = Sparkles, title, message, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center">
      <Icon className="w-8 h-8 mx-auto text-slate-300 mb-2" />
      {title && <div className="text-sm font-black text-slate-700 mb-1">{title}</div>}
      {message && <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto select-text">{message}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}