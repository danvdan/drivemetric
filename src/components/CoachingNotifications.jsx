import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { X, Lightbulb, ChevronRight } from "lucide-react";

export default function CoachingNotifications({ repName }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(null);

  const { data: replies = [] } = useQuery({
    queryKey: ["coachingReplies", repName, user?.id],
    queryFn: async () => {
      const all = await base44.entities.CoachingReply.list("-sent_date", 50);
      return all.filter(r => {
        if (r.status === "dismissed") return false;
        // Match by user_id first (most reliable), then by name
        if (r.user_id && user?.id && r.user_id === user.id) return true;
        const sp = (r.team_member_name || "").toLowerCase().trim();
        const rn = repName.toLowerCase().trim();
        return sp === rn || sp === rn.split(" ")[0];
      });
    },
    enabled: !!repName,
  });

  const dismiss = async (id) => {
    try {
      await base44.entities.CoachingReply.update(id, { status: "dismissed" });
    } catch (e) {
      console.error("Failed to dismiss coaching reply:", e);
    }
    queryClient.invalidateQueries({ queryKey: ["coachingReplies", repName, user?.id] });
  };

  if (replies.length === 0) return null;

  return (
    <div className="space-y-2">
      <AnimatePresence>
        {replies.slice(0, 3).map((reply, i) => (
          <motion.div
            key={reply.id}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: 100 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50/50 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0">
                    <Lightbulb className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">Coaching Tip</span>
                      {reply.sent_date && (
                        <span className="text-xs text-slate-400">{reply.sent_date.slice(5)}</span>
                      )}
                    </div>
                    {expanded === reply.id ? (
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed select-text">{reply.message}</p>
                    ) : (
                      <p className="text-sm text-slate-500 mt-0.5 line-clamp-1">{reply.message}</p>
                    )}
                    <div className="flex items-center gap-3 mt-2">
                      <button
                        onClick={() => setExpanded(expanded === reply.id ? null : reply.id)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
                      >
                        {expanded === reply.id ? "Show less" : "Read more"}
                        <ChevronRight className={`w-3 h-3 transition-transform ${expanded === reply.id ? "rotate-90" : ""}`} />
                      </button>
                      <button
                        onClick={() => dismiss(reply.id)}
                        className="text-xs font-semibold text-slate-400 hover:text-slate-600"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => dismiss(reply.id)}
                    className="text-slate-300 hover:text-slate-500 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}