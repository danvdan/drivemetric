import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Flame, Car } from "lucide-react";

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const now = new Date();
  const d = new Date(dateStr + "T00:00:00");
  const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return dateStr.slice(5);
}

function getHypeEmoji(sale, index) {
  if (sale.isBuyIn) return "💎";
  if (sale.isServiceDrive) return "🔧";
  if (index === 0) return "🔥";
  return sale.saleType === "New" ? "🚗" : "🔄";
}

export default function HighFiveFeed({ sales = [], title = "🔥 Recent Wins", maxItems = 5, isAdmin = false }) {
  const recent = [...sales]
    .filter((s) => !s.voided)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, maxItems);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Flame className="w-4 h-4 text-orange-500" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {recent.length === 0 ? (
          <div className="text-center py-6">
            <Car className="w-8 h-8 text-slate-200 mx-auto mb-2" />
            <p className="text-sm text-slate-400 font-medium">
              {isAdmin ? "No team sales logged yet — the first one's always the sweetest! 🚀" : "No wins logged yet — be the first to close one! 🚀"}
            </p>
          </div>
        ) : (
          recent.map((sale, i) => (
            <motion.div
              key={sale.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-gradient-to-r from-orange-50/50 to-white hover:from-orange-50 transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center shrink-0 text-lg">
                {getHypeEmoji(sale, i)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm text-slate-800 truncate">{sale.salesperson}</div>
                <div className="text-xs text-slate-500">
                  {sale.saleType} sale
                  {sale.isServiceDrive && " · Service Drive"}
                  {sale.isBuyIn && " · Buy-In"}
                </div>
              </div>
              <div className="text-xs text-slate-400 font-semibold shrink-0">{timeAgo(sale.date)}</div>
            </motion.div>
          ))
        )}
      </CardContent>
    </Card>
  );
}