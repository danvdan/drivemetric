import { Link } from "react-router-dom";
import { FileText } from "lucide-react";

export default function Terms() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white">
        <div className="max-w-3xl mx-auto px-5 h-16 flex items-center">
          <Link to="/" className="font-black">DriveMetric</Link>
          <Link to="/privacy" className="ml-auto text-sm font-semibold text-slate-500 hover:text-black">Privacy</Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-5 py-12">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8" />
          <h1 className="text-4xl font-black tracking-tight">Early Access Terms</h1>
        </div>
        <p className="text-sm text-slate-500 mt-3">Effective November 3, 2026</p>

        <div className="mt-10 space-y-8 text-[15px] leading-7 text-slate-700">
          <section>
            <h2 className="text-xl font-black text-slate-900">Using DriveMetric</h2>
            <p className="mt-2">DriveMetric is an automotive sales performance and accountability platform. You must provide accurate account information, keep login credentials secure, and use the service only for lawful business purposes.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Dealership accounts and authority</h2>
            <p className="mt-2">A person creating or administering a dealership workspace represents that they have authority to manage that workspace and invite users. Dealership administrators are responsible for deciding who should have access to their team's information.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Trials, subscriptions and pilots</h2>
            <p className="mt-2">Paid plans may include a 14-day free trial. A payment method may be required to begin the trial, and monthly billing begins after the trial unless the subscription is cancelled. Prices shown at checkout are the controlling prices. Selected pilot or test dealerships may receive temporary free access at DriveMetric's discretion.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Cancellations</h2>
            <p className="mt-2">Subscriptions may be cancelled through available billing or support controls. Access may end when cancellation takes effect. Refunds, when offered, are handled through the payment provider and applicable platform policy.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">AI and performance guidance</h2>
            <p className="mt-2">DriveMetric may provide AI-generated coaching, summaries and recommendations. These outputs are decision-support tools, not guarantees of sales results, employment outcomes, financial results, or professional advice. Users remain responsible for decisions and customer interactions.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Your data and content</h2>
            <p className="mt-2">You remain responsible for the information you enter. You grant DriveMetric the permissions reasonably necessary to host, process, analyze and display that information to provide the service and its enabled features.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Early access availability</h2>
            <p className="mt-2">Early access software can change, contain defects, or experience interruptions. Features, pricing and workflows may evolve. DriveMetric may modify or discontinue early access features as the product develops.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Acceptable use</h2>
            <p className="mt-2">Do not attempt to access another dealership's data, bypass security controls, interfere with the service, misuse another person's account, or use DriveMetric to store unlawful or intentionally harmful content.</p>
          </section>
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="font-black text-slate-900">Legal review</h2>
            <p className="mt-1 text-sm text-slate-600">These early-access terms are a product-operating baseline and should be reviewed by qualified legal counsel before broad commercial rollout.</p>
          </section>
        </div>
      </main>
    </div>
  );
}
