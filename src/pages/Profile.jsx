import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, LogOut, Mail } from "lucide-react";

export default function Profile() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 pb-16 max-w-md mx-auto">
      <div className="bg-black text-white rounded-2xl p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <User className="w-8 h-8" />
          <div>
            <h1 className="text-2xl font-black">My Profile</h1>
            <p className="text-slate-300 text-sm">Account details</p>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Account Info</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
            <User className="w-5 h-5 text-slate-400" />
            <div>
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Name</div>
              <div className="font-bold text-slate-800">{user?.full_name || "—"}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
            <Mail className="w-5 h-5 text-slate-400" />
            <div>
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Email</div>
              <div className="font-bold text-slate-800">{user?.email || "—"}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
            <div className="w-5 h-5 flex items-center justify-center">
              <span className="text-slate-400 font-bold text-xs">R</span>
            </div>
            <div>
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Role</div>
              <div className="font-bold text-slate-800 capitalize">{user?.role === "admin" ? "Manager" : "Salesperson"}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Button
        variant="destructive"
        className="w-full gap-2"
        onClick={() => base44.auth.logout()}
      >
        <LogOut className="w-4 h-4" />
        Sign Out
      </Button>
    </div>
  );
}