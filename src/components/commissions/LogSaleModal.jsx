import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { Button } from "@/components/ui/button";
import { X, ChevronDown } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { localDateString } from "@/lib/localDate";

function todayString() {
  return localDateString();
}

export default function LogSaleModal({ onClose, onSaved }) {
  const { user } = useAuth();
  const { names, members } = useTeamMembers();
  const [spDrawerOpen, setSpDrawerOpen] = useState(false);
  const [form, setForm] = useState({
    salesperson: "",
    date: todayString(),
    saleType: "New",
    isServiceDrive: false,
    isBuyIn: false,
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k, v) => { setError(""); setForm((f) => ({ ...f, [k]: v })); };

  const handleSave = async () => {
    if (!form.salesperson) return;
    setSaving(true);
    setError("");
    const member = members.find((m) => m.full_name === form.salesperson);
    const targetUserId = member?.user_id;
    if (!targetUserId) {
      setError(`${form.salesperson} is not linked to a DriveMetric user yet. Link the rep account before logging a sale.`);
      setSaving(false);
      return;
    }
    try {
      await base44.entities.CarSale.create({
        ...form,
        user_id: targetUserId,
        dealership_id: user?.dealership_id,
      });
      onSaved();
      onClose();
    } catch (e) {
      setError(e?.message || "Could not log this sale.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black">Log a Car Sale</h2>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase">Salesperson</label>
            <Drawer open={spDrawerOpen} onOpenChange={setSpDrawerOpen}>
              <DrawerTrigger asChild>
                <button
                  type="button"
                  className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-black flex items-center justify-between text-left"
                >
                  <span className={form.salesperson ? "text-slate-900 font-semibold" : "text-slate-400"}>
                    {form.salesperson || "Select salesperson..."}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </button>
              </DrawerTrigger>
              <DrawerContent>
                <DrawerHeader><DrawerTitle>Select Salesperson</DrawerTitle></DrawerHeader>
                <div className="px-4 pb-8 space-y-1" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 2rem)" }}>
                  {names.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => { set("salesperson", p); setSpDrawerOpen(false); }}
                      className={`w-full text-left px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                        form.salesperson === p ? "bg-black text-white" : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </DrawerContent>
            </Drawer>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase">Date</label>
            <input type="date" className="w-full border rounded-lg px-3 py-2 text-sm mt-1" value={form.date} onChange={(e) => set("date", e.target.value)} />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase">Type</label>
            <div className="flex gap-2 mt-1">
              {["New", "Used"].map((t) => (
                <button key={t} onClick={() => set("saleType", t)}
                  className={`flex-1 py-2 rounded-lg text-sm font-bold border transition-all ${form.saleType === t ? "bg-black text-white border-black" : "bg-white text-slate-600 border-slate-200"}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-500 uppercase">Bonuses</label>
            {[
              { key: "isServiceDrive", label: "Service Drive sale (+$200)" },
              { key: "isBuyIn", label: "Prospected Buy-In (+$500)" },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} className="w-4 h-4 rounded" />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase">Notes (optional)</label>
            <textarea className="w-full border rounded-lg px-3 py-2 text-sm mt-1 h-16 resize-none" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>
        </div>

        {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</div>}
        <Button className="w-full bg-black text-white" disabled={!form.salesperson || saving} onClick={handleSave}>
          {saving ? "Saving..." : "Log Sale"}
        </Button>
      </div>
    </div>
  );
}