import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock3, Inbox, Loader2 } from "lucide-react";

const statusLabel = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
};

export default function SupportPanel() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const rows = await base44.entities.SupportRequest.list("-created_date", 300);
      setTickets(rows || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const counts = useMemo(() => ({
    open: tickets.filter(t => t.status === "open").length,
    in_progress: tickets.filter(t => t.status === "in_progress").length,
    resolved: tickets.filter(t => t.status === "resolved").length,
  }), [tickets]);

  const setStatus = async (ticket, status) => {
    setBusy(ticket.id);
    try {
      await base44.entities.SupportRequest.update(ticket.id, { status });
      setTickets((rows) => rows.map((r) => r.id === ticket.id ? { ...r, status } : r));
    } finally {
      setBusy("");
    }
  };

  if (loading) {
    return <div className="py-20 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400" /></div>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-black dark:text-white">Support inbox</h2>
        <p className="text-sm text-slate-500">In-app requests from DriveMetric users. No fake support email required.</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          ["Open", counts.open, Inbox],
          ["In progress", counts.in_progress, Clock3],
          ["Resolved", counts.resolved, CheckCircle2],
        ].map(([label,value,Icon]) => (
          <Card key={label} className="p-4">
            <Icon className="w-4 h-4 text-slate-400" />
            <div className="text-2xl font-black mt-2 dark:text-white">{value}</div>
            <div className="text-xs text-slate-500">{label}</div>
          </Card>
        ))}
      </div>

      {!tickets.length ? (
        <Card className="p-10 text-center text-sm text-slate-400">No support requests yet.</Card>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <Card key={t.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase tracking-wide text-slate-400">{t.category}</span>
                    {t.priority === "urgent" && <span className="text-[10px] font-black rounded-full bg-red-50 text-red-600 px-2 py-0.5">URGENT</span>}
                    <span className="text-[10px] text-slate-400">{t.created_date ? new Date(t.created_date).toLocaleString() : ""}</span>
                  </div>
                  <div className="font-black mt-1 dark:text-white">{t.subject || "Support request"}</div>
                  <div className="text-xs text-slate-500 mt-1">{t.requester_name || "User"} · {t.requester_email}</div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 whitespace-pre-wrap">{t.message}</p>
                </div>
                <div className="text-xs font-bold text-slate-400">{statusLabel[t.status] || t.status}</div>
              </div>
              <div className="flex gap-2 mt-4">
                {t.status !== "in_progress" && t.status !== "resolved" && (
                  <Button size="sm" variant="outline" onClick={() => setStatus(t, "in_progress")} disabled={busy === t.id}>Start</Button>
                )}
                {t.status !== "resolved" && (
                  <Button size="sm" onClick={() => setStatus(t, "resolved")} disabled={busy === t.id}>Resolve</Button>
                )}
                {t.status === "resolved" && (
                  <Button size="sm" variant="outline" onClick={() => setStatus(t, "open")} disabled={busy === t.id}>Reopen</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
