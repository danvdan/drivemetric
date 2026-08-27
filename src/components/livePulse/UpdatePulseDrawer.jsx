import { useEffect, useState } from "react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useMyPulse } from "@/hooks/usePulse";
import { localDateString } from "@/lib/localDate";
import { Phone, CalendarCheck, Car, Users } from "lucide-react";

const FIELDS = [
  { key: "calls", label: "Calls", icon: Phone, color: "text-blue-500" },
  { key: "appointments", label: "Appointments", icon: CalendarCheck, color: "text-violet-500" },
  { key: "test_drives", label: "Test Drives", icon: Car, color: "text-amber-500" },
  { key: "fresh_customers", label: "Fresh Customers", icon: Users, color: "text-emerald-500" },
];

export default function UpdatePulseDrawer({ open, onOpenChange }) {
  const { toast } = useToast();
  const { pulse, updatePulse, upserting } = useMyPulse(localDateString());
  const [values, setValues] = useState({ calls: "", appointments: "", test_drives: "", fresh_customers: "" });

  // Pre-fill current numbers whenever the drawer opens / pulse loads.
  useEffect(() => {
    if (open) {
      setValues({
        calls: pulse?.calls != null ? String(pulse.calls) : "",
        appointments: pulse?.appointments != null ? String(pulse.appointments) : "",
        test_drives: pulse?.test_drives != null ? String(pulse.test_drives) : "",
        fresh_customers: pulse?.fresh_customers != null ? String(pulse.fresh_customers) : "",
      });
    }
  }, [open, pulse?.id]);

  const submit = async () => {
    try {
      await updatePulse({ values, source: "salesperson" });
      toast({ title: "Pulse updated", description: "Your live numbers are saved." });
      onOpenChange(false);
    } catch (e) {
      toast({ title: "Update failed", description: e?.message || "Could not save pulse.", variant: "destructive" });
    }
  };

  const adjust = (key, delta) => {
    setValues((v) => {
      const cur = Number(v[key]) || 0;
      return { ...v, [key]: String(Math.max(0, cur + delta)) };
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[90vh]">
        <DrawerHeader className="pb-1">
          <DrawerTitle className="text-xl font-black">Update My Pulse</DrawerTitle>
          <DrawerDescription>Tap the numbers, or use +/−. Takes seconds.</DrawerDescription>
        </DrawerHeader>

        <div className="px-4 pb-2 space-y-3">
          {FIELDS.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.key} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                <Icon className={`w-5 h-5 ${f.color} shrink-0`} />
                <span className="text-sm font-bold text-slate-700 flex-1">{f.label}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjust(f.key, -1)}
                    className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 font-black text-lg leading-none active:scale-95"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={values[f.key]}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                    className="w-16 h-12 text-center text-2xl font-black tabular-nums border border-slate-200 rounded-lg bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => adjust(f.key, +1)}
                    className="w-9 h-9 rounded-lg bg-emerald-500 text-white font-black text-lg leading-none active:scale-95"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <DrawerFooter>
          <Button onClick={submit} disabled={upserting} className="h-12 text-base font-black bg-emerald-600 hover:bg-emerald-700">
            {upserting ? "Saving…" : "UPDATE PULSE"}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}