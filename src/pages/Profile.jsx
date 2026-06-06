import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, LogOut, Mail, Pencil, Check, X, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

const SALESPEOPLE = ["CJ", "Ryan", "Kamal", "Mike", "Ghanim", "Emily", "Arkadii", "Keara", "Braiden", "John"];

export default function Profile() {
  const { user, checkUserAuth } = useAuth();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [salespersonName, setSalespersonName] = useState(user?.salesperson_name || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await base44.auth.updateMe({ salesperson_name: salespersonName });
      await checkUserAuth();
      toast({ title: "Profile updated!" });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setSalespersonName(user?.salesperson_name || "");
    setEditing(false);
  };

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
          {/* Read-only fields */}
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

          {/* Editable salesperson name */}
          <div className="p-3 bg-slate-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <Label className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Salesperson Name</Label>
              {!editing && (
                <button onClick={() => setEditing(true)} className="text-slate-400 hover:text-slate-700 transition-colors">
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </div>
            {editing ? (
              <div className="space-y-2">
                <div className="w-full border border-slate-200 rounded-lg bg-white overflow-hidden focus-within:ring-2 focus-within:ring-black">
                  {["", ...SALESPEOPLE].map((p) => (
                    <button
                      key={p || "__none__"}
                      type="button"
                      onClick={() => setSalespersonName(p)}
                      className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                        salespersonName === p
                          ? "bg-black text-white font-semibold"
                          : "hover:bg-slate-50 text-slate-700"
                      } ${!p ? "text-slate-400 italic border-b border-slate-100" : ""}`}
                    >
                      {p || "-- Select name --"}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleSave} disabled={saving || !salespersonName} className="gap-1">
                    {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                    {saving ? "Saving..." : "Save"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleCancel} disabled={saving} className="gap-1">
                    <X className="w-3 h-3" /> Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="font-bold text-slate-800">{user?.salesperson_name || <span className="text-slate-400 font-normal italic">Not set</span>}</div>
            )}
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