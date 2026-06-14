import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User } from "lucide-react";

export default function NameSetup({ onComplete }) {
  const { user } = useAuth();
  const [selected, setSelected] = useState("");
  const [saving, setSaving] = useState(false);

  // Fetch team members for any dealership (user may not have dealership_id yet)
  const { data: members = [], isLoading } = useQuery({
    queryKey: ["teamMembersForSetup"],
    queryFn: async () => {
      const all = await base44.entities.TeamMember.list();
      return all.filter((m) => m.active !== false);
    },
  });

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    const member = members.find((m) => m.full_name === selected);
    const dealershipId = member?.dealership_id || user?.dealership_id;
    await base44.auth.updateMe({
      salesperson_name: selected,
      dealership_id: dealershipId,
    });
    onComplete(selected, dealershipId);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center mx-auto mb-2">
            <User className="w-6 h-6 text-white" />
          </div>
          <CardTitle className="text-xl">Who are you?</CardTitle>
          <p className="text-sm text-slate-500 mt-1">Select your name to set up your account.</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading ? (
            <div className="text-center text-slate-400 py-6 text-sm">Loading team...</div>
          ) : members.length === 0 ? (
            <div className="space-y-3">
              <p className="text-center text-slate-500 text-sm">No team members set up yet. Enter your name to continue.</p>
              <Input
                placeholder="Your full name"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelected(m.full_name)}
                  className={`py-2.5 rounded-lg text-sm font-bold border-2 transition-all select-none ${
                    selected === m.full_name
                      ? "bg-black text-white border-black"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {m.full_name}
                </button>
              ))}
            </div>
          )}
          <Button
            className="w-full"
            disabled={!selected || saving}
            onClick={handleSave}
          >
            {saving ? "Saving..." : "Confirm & Continue"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}