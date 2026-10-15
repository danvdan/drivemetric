import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2 } from "lucide-react";

/**
 * Shown after Stripe redirects back from a successful checkout. Polls the
 * centralized entitlement check so we do not redirect before the Stripe webhook
 * has actually recorded an active/trialing subscription.
 */
export default function CheckoutSuccess() {
  const [msg, setMsg] = useState("Finalizing your workspace…");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    let attempts = 0;
    const poll = async () => {
      while (attempts < 30) {
        attempts++;
        try {
          const res = await base44.functions.invoke("checkAccess", {});
          const access = res?.data || res;
          if (access?.allowed) {
            window.location.href = "/";
            return;
          }
        } catch (_) {}
        await new Promise((r) => setTimeout(r, 2000));
      }
      setMsg("We're still setting things up. Refresh in a moment, or sign back in.");
    };
    poll();
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-4">
      <Loader2 className="w-8 h-8 animate-spin text-slate-700" />
      <div className="text-sm text-slate-500">{msg}</div>
    </div>
  );
}