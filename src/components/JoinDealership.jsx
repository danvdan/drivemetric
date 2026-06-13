import { Building2, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useState } from "react";

// Non-admin users see this if they haven't been linked to a dealership yet.
// Their admin must set their dealership_id via the User management panel.
export default function JoinDealership() {
  const [checking, setChecking] = useState(false);

  const handleCheckAgain = async () => {
    setChecking(true);
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 bg-white flex items-center justify-center p-6 z-50">
      <div className="w-full max-w-sm text-center space-y-4">
        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto">
          <Building2 className="w-8 h-8 text-slate-400" />
        </div>
        <h1 className="text-xl font-black">Waiting for Access</h1>
        <p className="text-slate-500 text-sm">
          Your account hasn't been linked to a dealership yet. Please ask your manager or admin to add you to their dealership workspace.
        </p>
        <button
          onClick={handleCheckAgain}
          disabled={checking}
          className="flex items-center gap-2 mx-auto px-4 py-2 bg-black text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
          Check Again
        </button>
        <button
          onClick={() => base44.auth.logout()}
          className="block text-xs text-slate-400 underline hover:text-slate-600 transition-colors mx-auto"
        >
          Sign out and use a different account
        </button>
      </div>
    </div>
  );
}