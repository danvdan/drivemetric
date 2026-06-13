import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Mail } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function InviteUserModal({ onClose, onInvited }) {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleInvite = async () => {
    if (!email.trim()) return;
    setLoading(true);
    try {
      await base44.users.inviteUser(email.trim(), "user");
      toast({ title: "Invite sent!", description: `${email} has been invited as staff.` });
      onInvited();
      onClose();
    } catch (e) {
      toast({ title: "Failed to invite", description: e?.message || "Check the email and try again.", variant: "destructive" });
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
          They'll receive an email invite. Once they sign up, come back here to link them to your dealership and set their salesperson name.
        </p>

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

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1 bg-black text-white" onClick={handleInvite} disabled={loading || !email.trim()}>
            {loading ? "Sending..." : "Send Invite"}
          </Button>
        </div>
      </div>
    </div>
  );
}