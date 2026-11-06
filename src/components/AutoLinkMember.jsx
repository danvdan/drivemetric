import { useEffect, useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import Pricing from "@/components/Pricing";
import { Button } from "@/components/ui/button";
import { Link2, ShieldCheck } from "lucide-react";\nimport { isAndroidPlayDistribution } from "@/lib/androidDistribution";

/**
 * Seamless onboarding: when a logged-in user with no dealership affiliation
 * arrives, try to auto-link them to a TeamMember by verified email (joining an
 * existing dealership for free). If no match is found, paid Pricing is only
 * shown when the platform owner has explicitly enabled billing. When billing is
 * paused, unmatched users are held at a safe account-link screen instead of being
 * pushed to Stripe/card entry.
 */
export default function AutoLinkMember({ user, setUser }) {
  const [status, setStatus] = useState("checking");\n  const isPlayStore = isAndroidPlayDistribution();
  const [message, setMessage] = useState("");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    (async () => {
      try {
        const res = await base44.functions.invoke("linkTeamMember", {});
        const result = res.data || res;
        if (result.linked && result.member) {
          setUser({
            ...user,
            salesperson_name: result.member.full_name,
            dealership_id: result.member.dealership_id,
          });
        } else if (result.error) {
          // An existing-team identity/link conflict is not a sales opportunity.
          // Never ask someone to pay to solve an account-link problem.
          setMessage(result.message || "Your DriveMetric team account needs manager attention.");
          setStatus("link_required");
        } else if (result.billing_enabled === true) {
          if (isPlayStore) {
            // First Play release is consumption-only: never steer a Play user
            // into Stripe/external checkout from the Play-distributed app.
            setMessage("This Play Store app is for existing DriveMetric subscribers and invited dealership users. If you were invited, ask your manager to confirm the email on your Team Member profile.");
            setStatus("link_required");
          } else {
            // Web + direct-install pilot users can use the normal paid onboarding.
            setStatus("pricing");
          }
        } else {
          setMessage(result.message || "Your account is not linked to a DriveMetric team member yet.");
          setStatus("link_required");
        }
      } catch (e) {
        // Fail closed: an onboarding/linking outage must never turn into a payment prompt.
        setMessage("We couldn't link your account automatically. Ask your manager to confirm the email on your Team Member profile, then try again.");
        setStatus("link_required");
      }
    })();
  }, []);

  if (status === "pricing") {
    return <Pricing user={user} />;
  }

  if (status === "link_required") {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm text-center space-y-5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900">Account needs linking</h1>
            <p className="text-sm text-slate-500 mt-2">{message}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4 text-left">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-800">
              <Link2 className="w-4 h-4" /> {isPlayStore ? "Existing access required" : "No payment is required"}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {isPlayStore
                ? "The Play Store version does not offer external checkout. Existing subscribers can sign in; invited dealership users should have their manager verify the email on their Team Member record."
                : "Your manager just needs to make sure the email on your Team Member record matches the email you used to sign in."}
            </p>
            {user?.email && <p className="text-xs font-semibold text-slate-700 mt-2">Signed in as: {user.email}</p>}
          </div>
          <Button className="w-full" onClick={() => window.location.reload()}>Try linking again</Button>
          <button
            onClick={() => base44.auth.logout()}
            className="text-xs text-slate-400 underline hover:text-slate-600"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-white">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
    </div>
  );
}