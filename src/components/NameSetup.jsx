import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User } from "lucide-react";

export default function NameSetup({ roster, onComplete }) {
  const [selected, setSelected] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setError("");
    try {
      // Link via backend function (service role) so RLS doesn't block it
      const res = await base44.functions.invoke("linkTeamMember", { pickName: selected });
      const result = res.data || res;
      if (result.linked && result.member) {
        onComplete(selected, result.member.dealership_id);
      } else if (result.error === "name_already_claimed") {
        setError(result.message);
        setSaving(false);
      } else {
        // No match found — persist name + dealership_id directly so the
        // user's profile is complete and all pages (Commissions, etc.) work
        const dealershipId = roster[0]?.dealership_id || null;
        await base44.auth.updateMe({
          salesperson_name: selected,
          dealership_id: dealershipId,
        });
        onComplete(selected, dealershipId);
      }
    } catch (e) {
      // Fallback: just set the name locally
      onComplete(selected, null);
    }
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
          {roster.length === 0 ? (
            <div className="space-y-3">
              <p className="text-center text-slate-500 text-sm">No team members found. Enter your name to continue.</p>
              <Input
                placeholder="Your full name"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto">
              {roster.map((m) => (
                <button
                  key={m.full_name}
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
          {error && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
              {error}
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