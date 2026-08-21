import { useEffect, useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import Pricing from "@/components/Pricing";

/**
 * Seamless onboarding: when a logged-in user with no dealership affiliation
 * arrives, try to auto-link them to a TeamMember by verified email (joining an
 * existing dealership for free). If no match is found, show the paid Pricing
 * page so they can start their own dealership or subscribe as an individual.
 */
export default function AutoLinkMember({ user, setUser }) {
  const [status, setStatus] = useState("checking");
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
          setStatus("pricing");
        }
      } catch (e) {
        setStatus("pricing");
      }
    })();
  }, []);

  if (status === "pricing") {
    return <Pricing user={user} />;
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-white">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
    </div>
  );
}