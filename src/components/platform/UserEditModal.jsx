import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { base44 } from "@/api/base44Client";
import { Loader2 } from "lucide-react";

export default function UserEditModal({ user, invite, onClose, onSaved }) {
  const [role, setRole] = useState(user?.role || "user");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setLoading(true);
    setError("");
    try {
      if (invite) {
        if (!email.trim()) {
          setError("Email required");
          setLoading(false);
          return;
        }
        const res = await base44.functions.invoke("manageUser", { action: "invite", email: email.trim(), role });
        const d = res?.data || res;
        if (d?.error) throw new Error(d.error);
      } else {
        const res = await base44.functions.invoke("manageUser", { action: "update", userId: user.id, role });
        const d = res?.data || res;
        if (d?.error) throw new Error(d.error);
      }
      onSaved();
      onClose();
    } catch (e) {
      setError(e?.message || "Failed");
    } finally {
      setLoading(false);
    }
  };

  const suspend = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await base44.functions.invoke("manageUser", { action: "suspend", userId: user.id });
      const d = res?.data || res;
      if (d?.error) throw new Error(d.error);
      onSaved();
      onClose();
    } catch (e) {
      setError(e?.message || "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {invite ? "Invite user" : `Manage ${user?.full_name || user?.email || ""}`}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {invite && (
            <div>
              <Label>Email</Label>
              <Input
                className="mt-1"
                type="email"
                placeholder="name@dealer.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}
          {!invite && user && (
            <div className="text-sm text-slate-500">{user.email}</div>
          )}
          <div>
            <Label>Role</Label>
            <div className="flex gap-2 mt-1">
              {["admin", "user"].map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold capitalize border-2 transition ${
                    role === r
                      ? "border-black bg-black text-white"
                      : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          {error && <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
        </div>
        <DialogFooter className="flex items-center justify-between">
          {!invite && user && (
            <Button variant="destructive" size="sm" onClick={suspend} disabled={loading}>
              Revoke access
            </Button>
          )}
          <div className="flex gap-2 ml-auto">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button onClick={save} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}