import { Building2, AlertTriangle, Store, LogOut } from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * Shown to an authenticated user who has no dealership affiliation and could
 * not be auto-linked to an existing team roster. Offers two paths:
 *  - Start a new dealership (manager/owner, requires a signup code)
 *  - Join an existing dealership (ask their manager to add their email)
 */
export default function OnboardingChoice({ message, onStartDealership }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7 text-amber-500" />
          </div>
          <h1 className="text-xl font-black text-slate-800">Let's get you set up</h1>
          <p className="text-sm text-slate-500">
            {message ||
              "We couldn't link your account to an existing dealership. Choose how you'd like to continue."}
          </p>
        </div>

        <div className="space-y-3">
          <button
            onClick={onStartDealership}
            className="w-full flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:border-black hover:bg-slate-50 transition-colors text-left"
          >
            <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center shrink-0">
              <Store className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-slate-800">Start a new dealership</div>
              <div className="text-xs text-slate-500">
                You're a manager or owner setting up a new workspace. You'll need a signup code.
              </div>
            </div>
          </button>

          <div className="w-full flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-white">
            <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              <div className="font-bold text-slate-700">Join an existing dealership</div>
              <div className="text-xs text-slate-500">
                Ask your manager to add your email to the team roster, then sign back in.
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={() => base44.auth.logout()}
          className="block mx-auto text-xs text-slate-400 underline hover:text-slate-600 transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}