import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import {
  ArrowRight, BarChart3, Brain, CheckCircle2, ClipboardCheck,
  DollarSign, ShieldCheck, Target, Users, Zap
} from "lucide-react";

const features = [
  { icon: Zap, title: "Live floor pulse", text: "Calls, appointments, test drives and units — visible without hunting through reports." },
  { icon: Brain, title: "AI coaching that remembers", text: "Turn real activity, commitments and objections into the next best coaching move." },
  { icon: ClipboardCheck, title: "10-second accountability", text: "Simple daily checkout closes the loop between what was planned and what actually happened." },
  { icon: Target, title: "Attack plans", text: "Reps leave with a plan. Managers can review, coach and follow up instead of starting from zero tomorrow." },
  { icon: DollarSign, title: "Commissions & pace", text: "Connect production to goals, pay plans and month-to-date pace in one place." },
  { icon: Users, title: "Built for the whole store", text: "One dealership subscription covers the team. Invited staff do not need their own card." },
];

export default function Landing() {
  const [plans, setPlans] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.functions.invoke("publicPlanInfo", {});
        const data = res?.data || res;
        setPlans(data);
      } catch (_) {
        setPlans(null);
      }
    })();
  }, []);

  const dealer = plans?.dealer_amount > 0 ? `$${plans.dealer_amount}` : null;
  const individual = plans?.individual_amount > 0 ? `$${plans.individual_amount}` : null;

  return (
    <div className="min-h-screen bg-[#07090d] text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07090d]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-black flex items-center justify-center font-black">D</div>
            <div>
              <div className="font-black leading-none">DriveMetric</div>
              <div className="text-[9px] uppercase tracking-[0.18em] text-slate-500 mt-1">Know the numbers. Make the move.</div>
            </div>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/login" className="px-4 py-2 text-sm font-bold text-slate-300 hover:text-white">Log in</Link>
            <Link to="/register" className="px-4 py-2 rounded-xl bg-white text-black text-sm font-black hover:bg-slate-100">
              Start free trial
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(circle at 70% 20%, rgba(99,102,241,.28), transparent 32%), radial-gradient(circle at 20% 70%, rgba(6,182,212,.18), transparent 28%)" }} />
          <div className="relative max-w-6xl mx-auto px-5 pt-20 pb-24 lg:pt-28 lg:pb-32 grid lg:grid-cols-[1.1fr_.9fr] gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/5 px-3 py-1.5 text-xs font-bold text-cyan-300 mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse" />
                EARLY ACCESS · BUILT FOR AUTOMOTIVE SALES
              </div>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-[-0.05em] leading-[0.94]">
                Stop guessing.<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-violet-300">
                  Run the floor.
                </span>
              </h1>
              <p className="mt-7 text-lg sm:text-xl text-slate-400 max-w-2xl leading-relaxed">
                DriveMetric turns daily activity into visible accountability, AI coaching and a clear next move — for reps and managers.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-white text-black px-6 py-3.5 font-black hover:bg-slate-100">
                  Start 14-day free trial <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/login" className="inline-flex items-center rounded-xl border border-white/15 px-6 py-3.5 font-bold text-slate-200 hover:bg-white/5">
                  I already have an account
                </Link>
              </div>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Secure Stripe checkout</span>
                <span>Card required</span>
                <span>No charge during 14-day trial</span>
                <span>Cancel anytime</span>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-4 shadow-2xl shadow-indigo-950/30">
              <div className="rounded-3xl bg-[#0d1118] border border-white/10 p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-black tracking-widest text-slate-500">FLOOR COMMAND</div>
                    <div className="text-xl font-black mt-1">10-second read</div>
                  </div>
                  <div className="rounded-full bg-emerald-400/10 text-emerald-300 px-3 py-1 text-xs font-black">LIVE</div>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-6">
                  {[["Units","7"],["Calls","143"],["Appts","18"],["Drives","11"]].map(([k,v]) => (
                    <div key={k} className="rounded-2xl bg-white/[0.05] p-3 text-center">
                      <div className="text-2xl font-black">{v}</div>
                      <div className="text-[10px] uppercase tracking-wide text-slate-500 mt-1">{k}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-2xl border border-violet-400/20 bg-violet-400/[0.06] p-4">
                  <div className="text-[10px] font-black tracking-widest text-violet-300">AI MANAGER MOVE</div>
                  <p className="text-sm text-slate-200 mt-2 leading-relaxed">
                    Ryan has activity but no appointment conversion. Coach the next two calls before asking for more volume.
                  </p>
                </div>
                <div className="mt-4 space-y-2">
                  {[
                    ["Needs you first","2 reps","amber"],
                    ["Winning now","3 reps","emerald"],
                    ["Checkout complete","5 / 6","cyan"],
                  ].map(([label,value]) => (
                    <div key={label} className="flex items-center justify-between rounded-xl bg-white/[0.035] px-4 py-3">
                      <span className="text-sm text-slate-400">{label}</span>
                      <span className="text-sm font-black">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-white/10 bg-white/[0.02]">
          <div className="max-w-6xl mx-auto px-5 py-16">
            <div className="max-w-2xl">
              <div className="text-xs font-black tracking-[0.2em] text-cyan-300">ONE OPERATING RHYTHM</div>
              <h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight">Activity → coaching → commitment → accountability.</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-4 mt-10">
              {[
                ["1", "Rep knows the move", "Today’s Move and Live Pulse keep the first screen focused on execution."],
                ["2", "Manager sees the exception", "DriveMetric surfaces who needs help, why, and what action is worth taking."],
                ["3", "Tomorrow remembers today", "Commitments and attack plans carry forward instead of disappearing after the meeting."],
              ].map(([n,t,d]) => (
                <div key={n} className="rounded-2xl border border-white/10 bg-white/[0.035] p-6">
                  <div className="w-9 h-9 rounded-xl bg-white text-black flex items-center justify-center font-black">{n}</div>
                  <div className="font-black text-lg mt-5">{t}</div>
                  <p className="text-sm text-slate-400 mt-2 leading-relaxed">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-5 py-20">
          <div className="text-center max-w-2xl mx-auto">
            <div className="text-xs font-black tracking-[0.2em] text-violet-300">SMALLER AS IT GETS SMARTER</div>
            <h2 className="mt-3 text-4xl font-black tracking-tight">Built to reduce management friction, not create another dashboard.</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-12">
            {features.map(({icon:Icon,title,text}) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 hover:bg-white/[0.05] transition-colors">
                <Icon className="w-6 h-6 text-cyan-300" />
                <div className="font-black text-lg mt-4">{title}</div>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-5 pb-24">
          <div className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.025] p-7 sm:p-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <div>
                <div className="text-xs font-black tracking-[0.2em] text-emerald-300">EARLY ACCESS PRICING</div>
                <h2 className="text-3xl font-black mt-2">Start with the way you sell.</h2>
                <p className="text-slate-400 mt-2">14-day free trial. Card required. Monthly billing starts after the trial unless you cancel.</p>
              </div>
              <Link to="/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-black px-5 py-3 font-black">
                Create account <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid md:grid-cols-2 gap-4 mt-8">
              <div className="rounded-2xl bg-black/20 border border-white/10 p-6">
                <div className="text-sm font-black text-slate-300">DEALERSHIP</div>
                <div className="text-4xl font-black mt-2">{dealer || "Early access"}{dealer && <span className="text-sm font-medium text-slate-500"> USD/mo</span>}</div>
                <div className="text-sm text-slate-400 mt-3">One subscription for the dealership team. Manager command centre, coaching, attack plans, commissions and rep access.</div>
              </div>
              <div className="rounded-2xl bg-black/20 border border-white/10 p-6">
                <div className="text-sm font-black text-slate-300">INDIVIDUAL</div>
                <div className="text-4xl font-black mt-2">{individual || "Early access"}{individual && <span className="text-sm font-medium text-slate-500"> USD/mo</span>}</div>
                <div className="text-sm text-slate-400 mt-3">For a salesperson tracking their own activity, performance, commitments and AI coaching.</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="max-w-6xl mx-auto px-5 py-8 flex flex-col sm:flex-row gap-4 sm:items-center text-xs text-slate-500">
          <div className="font-black text-slate-300">DriveMetric</div>
          <div>Know the numbers. Make the move.</div>
          <div className="sm:ml-auto flex gap-4">
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/login" className="hover:text-white">Log in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
