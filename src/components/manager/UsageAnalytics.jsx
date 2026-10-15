import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { localDateString } from "@/lib/localDate";
import { Activity, Brain, CheckCircle2, Radio, Users } from "lucide-react";

function daysAgo(count) {
  const d = new Date();
  d.setDate(d.getDate() - count);
  return localDateString(d);
}

function uniqueUsers(records) {
  return new Set(records.map((r) => r.user_id).filter(Boolean)).size;
}

export default function UsageAnalytics() {
  const { user } = useAuth();
  const dealershipId = user?.dealership_id;
  const today = localDateString();
  const sevenStart = daysAgo(6);
  const thirtyStart = daysAgo(29);
  const { members } = useTeamMembers();

  const { data: events = [] } = useQuery({
    queryKey: ["usageEvents", dealershipId, thirtyStart],
    queryFn: async () => {
      const all = await base44.entities.UsageEvent.list("-occurred_at", 1000);
      return all.filter((e) => e.dealership_id === dealershipId && e.date >= thirtyStart);
    },
    enabled: !!dealershipId,
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ["usageSubmissions", dealershipId, sevenStart],
    queryFn: async () => {
      const all = await base44.entities.EndOfDaySubmission.list("-date", 500);
      return all.filter((s) => s.dealership_id === dealershipId && s.date >= sevenStart);
    },
    enabled: !!dealershipId,
  });

  const { data: pulses = [] } = useQuery({
    queryKey: ["usagePulses", dealershipId, sevenStart],
    queryFn: async () => {
      const all = await base44.entities.DailyPulse.list("-date", 500);
      return all.filter((p) => p.dealership_id === dealershipId && p.date >= sevenStart);
    },
    enabled: !!dealershipId,
  });

  const activeLinked = members.filter((m) => m.active !== false && (m.role || "Sales Rep") === "Sales Rep" && m.user_id);
  const activeUserIds = new Set(activeLinked.map((m) => m.user_id));
  const todayEvents = events.filter((e) => e.date === today);
  const todayRepEvents = todayEvents.filter((e) => activeUserIds.has(e.user_id));
  const weekEvents = events.filter((e) => e.date >= sevenStart);
  const todaySubs = submissions.filter((s) => s.date === today && activeUserIds.has(s.user_id));
  const todayPulses = pulses.filter((p) => p.date === today && activeUserIds.has(p.user_id));
  const todayActiveUsers = new Set([
    ...todayRepEvents.map((e) => e.user_id),
    ...todaySubs.map((s) => s.user_id),
    ...todayPulses.map((p) => p.user_id),
  ].filter(Boolean));

  const eventCount = (type) => weekEvents.filter((e) => e.event_type === type).length;
  const eventUsers = (type) => uniqueUsers(weekEvents.filter((e) => e.event_type === type));

  const workflowRows = [
    { label: "Home opened", count: eventCount("rep_home_view"), users: eventUsers("rep_home_view") },
    { label: "Pulse days recorded", count: pulses.length, users: uniqueUsers(pulses) },
    { label: "Checkout opened", count: eventCount("checkout_opened"), users: eventUsers("checkout_opened") },
    { label: "Checkout completed", count: submissions.length, users: uniqueUsers(submissions) },
    { label: "Ask Coach questions", count: eventCount("coach_question_asked"), users: eventUsers("coach_question_asked") },
    { label: "Manager coaching sent", count: eventCount("manager_coaching_sent"), users: eventUsers("manager_coaching_sent") },
    { label: "Attack plans reviewed", count: eventCount("attack_plan_reviewed"), users: eventUsers("attack_plan_reviewed") },
  ];

  const repRows = useMemo(() => {
    return activeLinked.map((m) => {
      const repEvents = weekEvents.filter((e) => e.user_id === m.user_id);
      const repSubs = submissions.filter((s) => s.user_id === m.user_id);
      const repPulses = pulses.filter((p) => p.user_id === m.user_id);
      const pulseDays = new Set(repPulses.map((p) => p.date)).size;
      const lastSeen = repEvents[0]?.occurred_at || repPulses[0]?.metrics_updated_at || repSubs[0]?.updated_date || null;
      return {
        name: m.full_name,
        events: repEvents.length,
        checkouts: repSubs.length,
        pulseDays,
        lastSeen,
      };
    }).sort((a, b) => b.events - a.events || b.checkouts - a.checkouts);
  }, [activeLinked, weekEvents, submissions, pulses]);

  const trackedStart = events.length
    ? [...events].sort((a, b) => (a.date || "").localeCompare(b.date || ""))[0]?.date
    : today;

  const cards = [
    { label: "Active Today", value: `${todayActiveUsers.size}/${activeLinked.length}`, icon: Users },
    { label: "Pulse Today", value: `${uniqueUsers(todayPulses)}/${activeLinked.length}`, icon: Radio },
    { label: "Checkouts Today", value: `${uniqueUsers(todaySubs)}/${activeLinked.length}`, icon: CheckCircle2 },
    { label: "Coach Questions", value: eventCount("coach_question_asked"), icon: Brain, suffix: "7d" },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-black text-slate-900">DRIVEMETRIC USAGE</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pulse and checkout history are available immediately. Feature-level tracking started {trackedStart}.
          </p>
        </div>
        <div className="text-[11px] font-bold text-slate-400">Last 7 days unless noted</div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map(({ label, value, icon: Icon, suffix }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
            <Icon className="w-4 h-4 text-slate-400 mb-2" />
            <div className="text-2xl font-black text-slate-900">{value}</div>
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}{suffix ? ` · ${suffix}` : ""}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <div className="font-black text-sm text-slate-800">What is actually being used?</div>
            <div className="text-xs text-slate-400">Actions and unique users in the last 7 days.</div>
          </div>
          <div className="divide-y divide-slate-100">
            {workflowRows.map((row) => (
              <div key={row.label} className="flex items-center justify-between px-4 py-2.5">
                <span className="text-sm font-semibold text-slate-700">{row.label}</span>
                <div className="text-right">
                  <span className="text-sm font-black text-slate-900">{row.count}</span>
                  <span className="text-[11px] text-slate-400 ml-2">{row.users} users</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <div className="font-black text-sm text-slate-800">Rep adoption</div>
            <div className="text-xs text-slate-400">Existing Pulse/checkouts + tracked app actions.</div>
          </div>
          <div className="divide-y divide-slate-100">
            {repRows.map((r) => (
              <div key={r.name} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-800 truncate">{r.name}</div>
                  <div className="text-[11px] text-slate-400">{r.pulseDays} pulse days · {r.checkouts} checkouts</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-black text-slate-900">{r.events}</div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">tracked actions</div>
                </div>
              </div>
            ))}
            {repRows.length === 0 && <div className="px-4 py-6 text-sm text-slate-400 text-center">No linked active reps.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}
