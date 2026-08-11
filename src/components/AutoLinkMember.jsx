import { useEffect, useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import NameSetup from "@/components/NameSetup";
import { AlertTriangle } from "lucide-react";

/**
 * Seamless onboarding: when a non-admin logs in for the first time, call the
 * linkTeamMember backend function (service role) to auto-match their login
 * email to a TeamMember record. Falls back to manual name selection if no
 * email match is found.
 */
export default function AutoLinkMember({ user, setUser }) {
  const [status, setStatus] = useState("checking"); // "checking" | "manual" | "blocked"
  const [roster, setRoster] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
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
        } else if (result.error === "name_already_claimed" || result.error === "unverified_pick") {
          setErrorMsg(result.message);
          setStatus("blocked");
        } else {
          // No verified email match — require manager action; do not allow self-assignment
          setErrorMsg(result.message || "We could not verify your account. Please ask your manager to add your email to your team member record, or to invite you.");
          setStatus("blocked");
        }
      } catch (e) {
        setStatus("manual");
      }
    })();
  }, []);

  if (status === "blocked") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-sm text-center space-y-4">
          <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7 text-amber-500" />
          </div>
          <h2 className="text-xl font-black text-slate-800">Account Verification Required</h2>
          <p className="text-sm text-slate-500">{errorMsg}</p>
          <button
            onClick={() => base44.auth.logout()}
            className="text-sm text-slate-400 underline hover:text-slate-600"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (status === "manual") {
    return (
      <NameSetup
        roster={roster}
        onComplete={(name, dealershipId) =>
          setUser({
            ...user,
            salesperson_name: name,
            dealership_id: dealershipId || user.dealership_id,
          })
        }
      />
    );
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-white">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
    </div>
  );
}