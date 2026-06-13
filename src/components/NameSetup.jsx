import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User } from "lucide-react";

const SALESPEOPLE = ["CJ", "Ryan", "Kamal", "Mike", "Ghanim", "Emily", "Arkadii", "Keara", "Braiden", "John"];

export default function NameSetup({ onComplete }) {
  const [selected, setSelected] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    await base44.auth.updateMe({ salesperson_name: selected });
    onComplete(selected);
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
          <div className="grid grid-cols-3 gap-2">
            {SALESPEOPLE.map((name) => (
              <button
                key={name}
                onClick={() => setSelected(name)}
                className={`py-2.5 rounded-lg text-sm font-bold border-2 transition-all select-none ${
                  selected === name
                    ? "bg-black text-white border-black"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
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