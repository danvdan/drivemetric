import { useEffect, useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import NameSetup from "@/components/NameSetup";

/**
 * Seamless onboarding: when a non-admin logs in for the first time, match their
 * login email to an existing TeamMember record and adopt that record's canonical
 * name + dealership. This guarantees one identity per person and prevents the
 * "duplicate salesperson" problem caused by manually typed/picked names.
 * Falls back to manual name selection only if no email match is found.
 */
export default function AutoLinkMember({ user, setUser }) {
  const [status, setStatus] = useState("checking"); // "checking" | "manual"
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    (async () => {
      const email = (user.email || "").trim().toLowerCase();
      let member = null;
      if (email) {
        const all = await base44.entities.TeamMember.list();
        member = all.find(
          (m) => (m.email || "").trim().toLowerCase() === email && m.active !== false
        );
      }

      if (member) {
        await base44.auth.updateMe({
          salesperson_name: member.full_name,
          dealership_id: member.dealership_id,
        });
        setUser({
          ...user,
          salesperson_name: member.full_name,
          dealership_id: member.dealership_id,
        });
      } else {
        setStatus("manual");
      }
    })();
  }, []);

  if (status === "manual") {
    return (
      <NameSetup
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