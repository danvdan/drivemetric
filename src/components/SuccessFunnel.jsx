import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Phone, Car, Target, ArrowDown } from "lucide-react";

export default function SuccessFunnel({ calls = 0, testDrives = 0, sales = 0 }) {
  const max = Math.max(calls, 1);
  const callsPct = 100;
  const drivesPct = Math.max(2, (testDrives / max) * 100);
  const salesPct = Math.max(2, (sales / max) * 100);

  const callsToDrivesRate = calls > 0 ? Math.round((testDrives / calls) * 100) : 0;
  const drivesToSalesRate = testDrives > 0 ? Math.round((sales / testDrives) * 100) : 0;
  const overallRate = calls > 0 ? Math.round((sales / calls) * 100) : 0;

  const getHype = () => {
    if (sales === 0 && calls > 0) return { text: "The pipeline's primed — keep dialing, the sales will come! 📞", color: "text-blue-600" };
    if (overallRate >= 25) return { text: "Elite closing rate — you don't just work hard, you work smart! 💎", color: "text-green-600" };
    if (overallRate >= 15) return { text: "Strong conversion — every call is getting you closer! 🔥", color: "text-emerald-600" };
    if (overallRate >= 8) return { text: "Solid pipeline — more butts in seats = more sales! 🚗", color: "text-amber-600" };
    if (calls > 0) return { text: "Keep filling the funnel — the numbers will turn! 💪", color: "text-slate-600" };
    return { text: "Start dialing — every champion started at zero! 🚀", color: "text-slate-500" };
  };

  const hype = getHype();

  const stages = [
    { icon: Phone, label: "Calls Made", value: calls, pct: callsPct, gradient: "from-blue-500 to-cyan-400", delay: 0 },
    { icon: Car, label: "Test Drives", value: testDrives, pct: drivesPct, gradient: "from-cyan-500 to-teal-400", delay: 0.1 },
    { icon: Target, label: "Sales", value: sales, pct: salesPct, gradient: "from-green-500 to-emerald-400", delay: 0.2 },
  ];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          📊 Sales Funnel
          {overallRate > 0 && (
            <span className="ml-auto text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-bold">
              {overallRate}% close rate
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {stages.map((stage, idx) => (
          <div key={stage.label}>
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${stage.gradient} flex items-center justify-center shrink-0`}>
                <stage.icon className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1">
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-bold text-slate-700">{stage.label}</span>
                  <span className="font-black text-slate-900">{stage.value}</span>
                </div>
                <div className="h-7 bg-slate-100 rounded-lg overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${stage.pct}%` }}
                    transition={{ delay: stage.delay, duration: 0.6, ease: "easeOut" }}
                    className={`h-full bg-gradient-to-r ${stage.gradient} rounded-lg`}
                  />
                </div>
              </div>
            </div>
            {idx < stages.length - 1 && (
              <div className="flex items-center justify-center gap-2 py-1 pl-12">
                <span className="text-xs font-bold text-slate-400">
                  {idx === 0 ? `${callsToDrivesRate}%` : `${drivesToSalesRate}%`}
                </span>
                <ArrowDown className="w-3 h-3 text-slate-300" />
              </div>
            )}
          </div>
        ))}
        <div className={`text-center text-sm font-bold ${hype.color} pt-3`}>
          {hype.text}
        </div>
      </CardContent>
    </Card>
  );
}