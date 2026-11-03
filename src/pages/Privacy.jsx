import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

export default function Privacy() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b bg-white">
        <div className="max-w-3xl mx-auto px-5 h-16 flex items-center">
          <Link to="/" className="font-black">DriveMetric</Link>
          <Link to="/terms" className="ml-auto text-sm font-semibold text-slate-500 hover:text-black">Terms</Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-5 py-12">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-8 h-8" />
          <h1 className="text-4xl font-black tracking-tight">Privacy Notice</h1>
        </div>
        <p className="text-sm text-slate-500 mt-3">Effective November 3, 2026</p>

        <div className="mt-10 space-y-8 text-[15px] leading-7 text-slate-700">
          <section>
            <h2 className="text-xl font-black text-slate-900">What DriveMetric collects</h2>
            <p className="mt-2">DriveMetric may collect account information such as name and email, dealership membership, sales activity and performance metrics, goals, checkout responses, coaching content, support requests, and subscription status or billing identifiers needed to operate the service.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">How the information is used</h2>
            <p className="mt-2">Information is used to provide dashboards, accountability workflows, commissions, performance reporting, AI-assisted coaching, customer support, account administration, security, and subscription access.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Dealership visibility</h2>
            <p className="mt-2">Users connected to a dealership should expect authorized dealership managers to see relevant team activity and performance information. DriveMetric separates dealership workspaces so one dealership should not receive another dealership's operational data through normal app access.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">AI features</h2>
            <p className="mt-2">When AI coaching features are used, relevant performance data, prompts, commitments, objections, and coaching context may be processed to generate recommendations. AI-generated guidance can be incomplete or incorrect and should be reviewed by the user or manager.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Payments</h2>
            <p className="mt-2">Subscription checkout is handled through Stripe. DriveMetric stores subscription identifiers and status needed to control access; it does not need to store full payment-card numbers in the application database.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Service providers and security</h2>
            <p className="mt-2">DriveMetric relies on service providers for hosting, authentication, payments, and AI-enabled features. Reasonable technical and access controls are used to protect information, but no online service can guarantee absolute security.</p>
          </section>
          <section>
            <h2 className="text-xl font-black text-slate-900">Retention and account requests</h2>
            <p className="mt-2">Information may be retained while an account or dealership workspace is active and as reasonably required for operational, billing, security, or legal purposes. Signed-in users can use the Contact page for privacy, access, correction, or deletion-related requests.</p>
          </section>
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="font-black text-slate-900">Early access notice</h2>
            <p className="mt-1 text-sm text-slate-600">DriveMetric is in early access. This notice describes current product behaviour and should be reviewed with qualified legal counsel before a broad commercial launch or expansion into additional jurisdictions.</p>
          </section>
        </div>
      </main>
    </div>
  );
}
