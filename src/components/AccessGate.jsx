import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import Pricing from "@/components/Pricing";
import { ShieldAlert } from "lucide-react";

export default function AccessGate({ user, children }) {
  const [state, setState] = useState({ loading: true, result: null, error: "" });
  const requestRef = useRef(0);

  useEffect(() => {
    if (!user?.id) return;
    const requestId = ++requestRef.current;
    setState({ loading: true, result: null, error: "" });

    (async () => {
      try {
        const res = await base44.functions.invoke("checkAccess", {});
        if (requestRef.current !== requestId) return;
        const result = res?.data || res;
        if (result?.error) throw new Error(result.error);
        if (typeof window !== "undefined") {
          if (result?.allowed && result?.access_mode) sessionStorage.setItem("drivemetric_access_mode", result.access_mode);
          else sessionStorage.removeItem("drivemetric_access_mode");
        }
        setState({ loading: false, result, error: "" });
      } catch (e) {
        if (requestRef.current !== requestId) return;
        setState({
          loading: false,
          result: null,
          error: e?.message || "DriveMetric could not verify subscription access.",
        });
      }
    })();
  }, [user?.id, user?.dealership_id]);

  if (state.loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  // Fail closed. A billing/access service problem should never accidentally
  // grant a paid workspace or send somebody into an uncontrolled loop.
  if (state.error) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center space-y-4">
          <ShieldAlert className="w-8 h-8 mx-auto text-amber-500" />
          <h1 className="text-xl font-black">Access check unavailable</h1>
          <p className="text-sm text-slate-500">{state.error}</p>
          <button className="text-sm font-bold underline" onClick={() => window.location.reload()}>Try again</button>
        </div>
      </div>
    );
  }

  if (state.result?.allowed && state.result?.user_repaired) {
    window.location.reload();
    return null;
  }

  if (state.result?.allowed) return children;

  if (state.result?.billing_enabled === true) {
    return <Pricing user={user} existingWorkspace={!!user?.dealership_id} />;
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center space-y-4">
        <ShieldAlert className="w-8 h-8 mx-auto text-amber-500" />
        <h1 className="text-xl font-black">Subscription required</h1>
        <p className="text-sm text-slate-500">
          This workspace is not part of the free DriveMetric pilot and does not have an active subscription.
        </p>
        <button className="text-xs text-slate-400 underline" onClick={() => base44.auth.logout()}>Sign out</button>
      </div>
    </div>
  );
}
