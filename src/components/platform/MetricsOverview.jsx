import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Building2, DollarSign, CreditCard, TrendingUp, RefreshCw } from "lucide-react";

function Kpi({ icon: Icon, label, value, sub }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase tracking-wide">
        <Icon className="w-4 h-4" /> {label}
      </div>
      <div className="mt-2 text-3xl font-black dark:text-white">{value}</div>
      {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
    </Card>
  );
}

export default function MetricsOverview({ metrics, onRefresh }) {
  const t = metrics?.totals || {};
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold dark:text-white">Company overview</h2>
        <Button variant="ghost" size="sm" onClick={onRefresh}>
          <RefreshCw className="w-4 h-4" /> Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <Kpi icon={Users} label="Users" value={t.users} sub={`${metrics?.roleCounts?.admin || 0} admins · ${metrics?.roleCounts?.user || 0} users`} />
        <Kpi icon={CreditCard} label="Active subs" value={t.activeSubscriptions} sub={`${t.dealerSubs || 0} dealer · ${t.individualSubs || 0} solo`} />
        <Kpi icon={DollarSign} label="MRR" value={`$${t.mrr || 0}`} sub="monthly recurring" />
        <Kpi icon={Building2} label="Dealerships" value={t.dealerships} sub={`${t.pastDue || 0} past due`} />
        <Kpi icon={TrendingUp} label="New (7d)" value={t.newSignups7} sub={`${t.newSignups30 || 0} in 30d`} />
        <Kpi icon={TrendingUp} label="Checkouts (30d)" value={t.totalSubmissions30d} sub="platform activity" />
      </div>

      {metrics?.churnSignals?.length > 0 && (
        <Card className="p-4 border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800">
          <div className="font-bold text-amber-700 dark:text-amber-400 text-sm mb-2">At-risk dealers</div>
          <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
            {metrics.churnSignals.map((c, i) => (
              <li key={i}>• {c.name} — {c.reason}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="p-4">
        <div className="font-bold dark:text-white text-sm mb-3">Dealerships</div>
        <div className="space-y-2">
          {metrics?.dealerships?.map((d) => (
            <div key={d.id} className="flex items-center justify-between text-sm py-1.5 border-b dark:border-slate-800 last:border-0">
              <div>
                <div className="font-semibold dark:text-white">{d.name}</div>
                <div className="text-xs text-slate-400">{d.brand || "No brand"}</div>
              </div>
              <div className="text-right text-xs text-slate-400">
                <div>{d.subsActive} active sub</div>
                <div>{d.submissions14d} checkouts · {d.lastActivity || "no activity"}</div>
              </div>
            </div>
          ))}
          {!metrics?.dealerships?.length && <div className="text-sm text-slate-400">No dealerships yet.</div>}
        </div>
      </Card>

      <Card className="p-4">
        <div className="font-bold dark:text-white text-sm mb-3">Recent subscriptions</div>
        <div className="space-y-2">
          {metrics?.recentSubscriptions?.map((s, i) => (
            <div key={i} className="flex items-center justify-between text-sm py-1.5 border-b dark:border-slate-800 last:border-0">
              <span className="dark:text-slate-200">{s.user || "Unknown"}</span>
              <span className="text-xs text-slate-400">{s.plan} · {s.status}</span>
            </div>
          ))}
          {!metrics?.recentSubscriptions?.length && <div className="text-sm text-slate-400">No subscriptions yet.</div>}
        </div>
      </Card>
    </div>
  );
}