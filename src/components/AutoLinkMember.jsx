import { useEffect, useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import NameSetup from "@/components/NameSetup";

/**
 * Seamless onboarding: when a non-admin logs in for the first time, call the
 * linkTeamMember backend function (service role) to auto-match their login
 * email to a TeamMember record. Falls back to manual name selection if no
 * email match is found.
 */
export default function AutoLinkMember({ user, setUser }) {
  const [status, setStatus] = useState("checking"); // "checking" | "manual"
  const [roster, setRoster] = useState([]);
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
          setRoster(result.roster || []);
          setStatus("manual");
        }
      } catch (e) {
        setStatus("manual");
      }
    })();
  }, []);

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