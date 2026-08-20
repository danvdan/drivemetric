import { useEffect, useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import OnboardingChoice from "@/components/OnboardingChoice";
import DealershipSignup from "@/components/DealershipSignup";

/**
 * Seamless onboarding: when a non-admin logs in for the first time, call the
 * linkTeamMember backend function (service role) to auto-match their login
 * email to a TeamMember record. If no verified match is found, present the
 * onboarding choice screen — letting the user either start a new dealership
 * (code-gated, promotes them to admin) or wait for their manager to add them.
 */
export default function AutoLinkMember({ user, setUser }) {
  const [status, setStatus] = useState("checking"); // "checking" | "choice" | "create"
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
        } else {
          // Not linked — offer the onboarding choice (start a dealership or wait).
          setErrorMsg(result.message || "");
          setStatus("choice");
        }
      } catch (e) {
        setErrorMsg(e?.message || "Something went wrong while verifying your account.");
        setStatus("choice");
      }
    })();
  }, []);

  if (status === "choice") {
    return (
      <OnboardingChoice
        message={errorMsg}
        onStartDealership={() => setStatus("create")}
      />
    );
  }

  if (status === "create") {
    return (
      <DealershipSignup
        user={user}
        onBack={() => setStatus("choice")}
        onComplete={(dealership, updatedUser) =>
          setUser({
            ...user,
            dealership_id: updatedUser?.dealership_id || dealership.id,
            role: updatedUser?.role || user.role,
            salesperson_name: updatedUser?.salesperson_name || user.salesperson_name,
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