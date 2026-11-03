import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { User, LogOut, Mail, Pencil, Check, X, Loader2, Trash2, ChevronDown, LifeBuoy, ShieldCheck, FileText } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
} from "@/components/ui/drawer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// Salesperson names are now fetched from the real TeamMember roster (see below).

export default function Profile() {
  const { user, checkUserAuth } = useAuth();
  const { toast } = useToast();
  const isAdmin = user?.role === "admin";
  const [editing, setEditing] = useState(false);
  const [salespersonName, setSalespersonName] = useState(user?.salesperson_name || "");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Fetch the real team roster so the dropdown always matches current TeamMember records
  const dealershipId = user?.dealership_id;
  const { data: teamMembers = [] } = useQuery({
    queryKey: ["teamMembers", dealershipId],
    queryFn: async () => {
      if (!dealershipId) return [];
      return base44.entities.TeamMember.filter({ dealership_id: dealershipId });
    },
    enabled: !!dealershipId,
  });
  const myTeamMember = teamMembers.find((m) => m.user_id === user?.id) || null;
  const displayRole = myTeamMember?.role || (user?.role === "admin" ? "Manager" : "User");
  const salespeopleOptions = teamMembers
    .filter((m) => m.active !== false && (m.role || "Sales Rep") === "Sales Rep")
    .map((m) => m.full_name)
    .sort((a, b) => a.localeCompare(b));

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

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await base44.entities.User.delete(user.id);
      base44.auth.logout();
    } catch {
      toast({ title: "Could not delete account", description: "Please contact support.", variant: "destructive" });
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 max-w-md mx-auto select-none">
      <div className="bg-black dark:bg-slate-700 text-white rounded-2xl p-6 shadow-lg">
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
          <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <User className="w-5 h-5 text-slate-400" />
            <div>
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Name</div>
              <div className="font-bold text-slate-800 dark:text-slate-100">{user?.full_name || "—"}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <Mail className="w-5 h-5 text-slate-400" />
            <div>
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Email</div>
              <div className="font-bold text-slate-800 dark:text-slate-100">{user?.email || "—"}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <div className="w-5 h-5 flex items-center justify-center">
              <span className="text-slate-400 font-bold text-xs">R</span>
            </div>
            <div>
              <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Role</div>
              <div className="font-bold text-slate-800 dark:text-slate-100">{displayRole}</div>
            </div>
          </div>

          {/* Editable salesperson name — only admins can change it */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <Label className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Team Identity</Label>
              {!editing && isAdmin && (
                <button onClick={() => setEditing(true)} className="text-slate-400 hover:text-slate-700 transition-colors">
                  <Pencil className="w-4 h-4" />
                </button>
              )}
            </div>
            {editing && isAdmin ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  className="w-full flex items-center justify-between px-3 py-2.5 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 transition-colors hover:border-slate-400"
                >
                  <span className={salespersonName ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-400 italic"}>
                    {salespersonName || "-- Select name --"}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </button>
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleSave} disabled={saving || !salespersonName} className="gap-1">
                    {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                    {saving ? "Saving..." : "Save"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleCancel} disabled={saving} className="gap-1">
                    <X className="w-3 h-3" /> Cancel
                  </Button>
                </div>
                <Drawer open={sheetOpen} onOpenChange={setSheetOpen}>
                  <DrawerContent className="max-h-[70vh]">
                    <DrawerHeader>
                      <DrawerTitle>Select Salesperson</DrawerTitle>
                    </DrawerHeader>
                    <div className="overflow-y-auto px-4 pb-2 flex-1">
                      {["", ...salespeopleOptions].map((p) => (
                        <button
                          key={p || "__none__"}
                          type="button"
                          onClick={() => {
                            setSalespersonName(p);
                            setSheetOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 text-sm rounded-lg transition-colors ${
                            salespersonName === p
                              ? "bg-black text-white font-semibold"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                          } ${!p ? "text-slate-400 italic" : ""}`}
                        >
                          {p || "-- Select name --"}
                        </button>
                      ))}
                    </div>
                    <DrawerFooter className="pt-2" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
                      <Button variant="outline" onClick={() => setSheetOpen(false)}>Done</Button>
                    </DrawerFooter>
                  </DrawerContent>
                </Drawer>
              </div>
            ) : (
              <div className="font-bold text-slate-800 dark:text-slate-100">{user?.salesperson_name || <span className="text-slate-400 font-normal italic">Not set</span>}</div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-3 space-y-1">
          <Link to="/contact" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            <LifeBuoy className="w-5 h-5 text-slate-400" />
            <div><div className="font-bold text-sm">Support</div><div className="text-xs text-slate-400">Report a bug, billing issue or account problem</div></div>
          </Link>
          <Link to="/privacy" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            <ShieldCheck className="w-5 h-5 text-slate-400" />
            <div><div className="font-bold text-sm">Privacy</div><div className="text-xs text-slate-400">How DriveMetric handles account and performance data</div></div>
          </Link>
          <Link to="/terms" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            <FileText className="w-5 h-5 text-slate-400" />
            <div><div className="font-bold text-sm">Terms</div><div className="text-xs text-slate-400">Early-access product and subscription terms</div></div>
          </Link>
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

      {/* Delete Account */}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" className="w-full gap-2 text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950">
            <Trash2 className="w-4 h-4" />
            Delete Account
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This action is permanent and cannot be undone. All your data will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleDeleteAccount}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Yes, delete my account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}