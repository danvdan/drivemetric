import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Flame, Car, Trophy, Phone, CalendarCheck, Zap } from "lucide-react";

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

// Merge car sales + high-performing submissions into one sorted win timeline
function buildWinFeed(sales = [], submissions = []) {
  const wins = [];

  // Car sales = wins
  for (const sale of sales) {
    if (sale.voided) continue;
    let emoji = sale.saleType === "New" ? "🚗" : "🔄";
    let label = `${sale.saleType} Sale`;
    if (sale.isBuyIn) { emoji = "💎"; label = "Buy-In Sale"; }
    else if (sale.isServiceDrive) { emoji = "🔧"; label = "Service Drive Sale"; }
    wins.push({
      id: `sale-${sale.id}`,
      date: sale.date,
      emoji,
      label,
      sub: sale.notes || sale.salesperson,
      sortDate: sale.date,
    });
  }

  // High-scoring checkouts = wins
  for (const sub of submissions) {
    const score = Number(sub.score) || 0;
    const calls = Number(sub.callsMade) || 0;
    const appts = Number(sub.appointmentsBooked) || 0;

    // Score 80+ = trophy win
    if (score >= 80) {
      wins.push({
        id: `score-${sub.id}`,
        date: sub.date,
        emoji: "🏆",
        label: `${score} Point Day!`,
        sub: `${calls} calls · ${appts} appts`,
        sortDate: sub.date,
      });
    }
    // 10+ calls = dialing win
    else if (calls >= 10) {
      wins.push({
        id: `calls-${sub.id}`,
        date: sub.date,
        emoji: "📞",
        label: `${calls} Calls Made`,
        sub: `Grinding the phones on ${sub.date.slice(5)}`,
        sortDate: sub.date,
      });
    }
    // 3+ appts = appointment win
    else if (appts >= 3) {
      wins.push({
        id: `appts-${sub.id}`,
        date: sub.date,
        emoji: "📅",
        label: `${appts} Appointments Booked`,
        sub: `Pipeline building on ${sub.date.slice(5)}`,
        sortDate: sub.date,
      });
    }
  }

  return wins.sort((a, b) => (b.sortDate || "").localeCompare(a.sortDate || ""));
}

function WinIcon({ emoji }) {
  const gradient = "from-orange-400 to-amber-500";
  return (
    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0 text-xl shadow-sm`}>
      {emoji}
    </div>
  );
}

export default function WinFeed({ sales = [], submissions = [], maxItems = 8 }) {
  const wins = buildWinFeed(sales, submissions).slice(0, maxItems);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Flame className="w-4 h-4 text-orange-500" />
          🏆 My Win Feed
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {wins.length === 0 ? (
          <div className="text-center py-8">
            <Trophy className="w-10 h-10 text-slate-200 mx-auto mb-2" />
            <p className="text-sm text-slate-400 font-medium">
              No wins yet — log a sale or crush your daily score to fill this feed! 🚀
            </p>
          </div>
        ) : (
          wins.map((win, i) => (
            <motion.div
              key={win.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-gradient-to-r from-orange-50/50 to-white hover:from-orange-50 transition-colors"
            >
              <WinIcon emoji={win.emoji} />
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm text-slate-800 truncate">{win.label}</div>
                <div className="text-xs text-slate-500 truncate">{win.sub}</div>
              </div>
              <div className="text-xs text-slate-400 font-semibold shrink-0">{timeAgo(win.date)}</div>
            </motion.div>
          ))
        )}
      </CardContent>
    </Card>
  );
}