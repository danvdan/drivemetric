import { CheckCircle2, Clock, Umbrella, AlertOctagon } from "lucide-react";

const STATUS = {
  submitted: { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200", label: "Submitted", tag: "bg-emerald-100 text-emerald-700" },
  pending: { icon: Clock, color: "text-blue-500", bg: "bg-blue-50 border-blue-200", label: "Pending", tag: "bg-blue-100 text-blue-700" },
  dayOff: { icon: Umbrella, color: "text-slate-400", bg: "bg-slate-50 border-slate-200", label: "Day Off", tag: "bg-slate-200 text-slate-500" },
  missing: { icon: AlertOctagon, color: "text-red-500", bg: "bg-red-50 border-red-300", label: "Missing", tag: "bg-red-100 text-red-700" },
};

export default function CheckoutAccountability({ checkoutStatus, nearEod }) {
  const counts = checkoutStatus.reduce((acc, c) => { acc[c.status] = (acc[c.status] || 0) + 1; return acc; }, {});
  const order = ["missing", "pending", "submitted", "dayOff"];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <ClipboardIcon />
          <h2 className="text-lg font-black text-slate-900 tracking-tight">CHECKOUT ACCOUNTABILITY</h2>
        </div>
        {nearEod && counts.missing > 0 && (
          <span className="text-xs font-black text-red-600 bg-red-100 px-3 py-1 rounded-full animate-pulse">
            {counts.missing} missing · near end of day
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {order.map(s => {
          const st = STATUS[s];
          const Icon = st.icon;
          return (
            <div key={s} className={`rounded-xl border p-3 ${st.bg}`}>
              <Icon className={`w-4 h-4 ${st.color} mb-1`} />
              <div className="text-xl font-black text-slate-900">{counts[s] || 0}</div>
              <div className="text-[11px] text-slate-500 font-semibold uppercase">{st.label}</div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-card divide-y">
        {checkoutStatus.map(c => {
          const st = STATUS[c.status];
          const Icon = st.icon;
          const highlight = c.status === "missing" && nearEod;
          return (
            <div key={c.name} className={`flex items-center justify-between px-4 py-2.5 ${highlight ? "bg-red-50" : ""}`}>
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${st.color}`} />
                <span className="font-bold text-sm text-slate-800">{c.name.split(" ")[0]}</span>
                {c.submission && (
                  <span className="text-xs text-slate-400">
                    {c.submission.callsMade || 0} calls · {c.submission.appointmentsBooked || 0} appts · {c.submission.score ?? "—"}pts
                  </span>
                )}
              </div>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${st.tag}`}>{st.label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ClipboardIcon() {
  return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
}