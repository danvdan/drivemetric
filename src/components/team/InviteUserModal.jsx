import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Mail } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function InviteUserModal({ onClose, onInvited }) {
  const { toast } = useToast();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [teamRole, setTeamRole] = useState("Staff");
  const [loading, setLoading] = useState(false);

  const handleInvite = async () => {
    if (!fullName.trim() || !email.trim()) return;
    setLoading(true);
    try {
      const res = await base44.functions.invoke("inviteStaff", {
        full_name: fullName.trim(),
        email: email.trim(),
        team_role: teamRole,
      });
      const result = res?.data || res;
      if (result?.error) throw new Error(result.error);

      const description = result.linked_existing_user
        ? `${fullName} already had an account and is now linked to this dealership.`
        : result.invited
          ? `${fullName} was added to the team and the invite was sent.`
          : `${fullName} was added to the team. ${result.invite_warning || "They can sign up with this email to auto-link."}`;

      toast({ title: "Staff access ready", description });
      onInvited();
      onClose();
    } catch (e) {
      toast({ title: "Could not add staff", description: e?.message || "Check the details and try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-slate-600" />
            <h2 className="text-lg font-black">Invite Staff</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-500">
          This creates their dealership access first, then sends the invite. Existing accounts are linked immediately, so Honda Red Deer staff will never be pushed into paid signup.
        </p>

        <div>
          <Label>Full Name</Label>
          <Input
            className="mt-1"
            placeholder="Oliver Otten"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

        <div>
          <Label>Email Address</Label>
          <Input
            className="mt-1"
            type="email"
            placeholder="staff@dealership.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleInvite()}
          />
        </div>

        <div>
          <Label>Team Role</Label>
          <div className="flex gap-2 mt-2 flex-wrap">
            {["Sales Rep", "Manager", "Staff"].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setTeamRole(role)}
                className={`px-3 py-2 rounded-lg text-xs font-bold border-2 ${teamRole === role ? "bg-black text-white border-black" : "bg-white text-slate-600 border-slate-200"}`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1 bg-black text-white" onClick={handleInvite} disabled={loading || !fullName.trim() || !email.trim()}>
            {loading ? "Adding..." : "Add & Invite"}
          </Button>
        </div>
      </div>
    </div>
  );
}