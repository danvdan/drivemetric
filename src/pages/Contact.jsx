import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MessageSquare, Send, CheckCircle2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export default function Contact() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ category: "technical", subject: "", message: "", priority: "normal" });
  const [sending, setSending] = useState(false);
  const [recent, setRecent] = useState([]);

  const loadRecent = async () => {
    if (!user?.id) return;
    try {
      const rows = await base44.entities.SupportRequest.filter({ user_id: user.id }, "-created_date", 10);
      setRecent(rows || []);
    } catch (_) {
      setRecent([]);
    }
  };

  useEffect(() => { loadRecent(); }, [user?.id]);

  const submit = async () => {
    if (!form.message.trim() || !user?.id || !user?.dealership_id) return;
    setSending(true);
    try {
      await base44.entities.SupportRequest.create({
        dealership_id: user.dealership_id,
        user_id: user.id,
        requester_email: user.email || "",
        requester_name: user.salesperson_name || user.full_name || "",
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
        status: "open",
        priority: form.priority,
        source: "in_app",
      });
      setForm({ category: "technical", subject: "", message: "", priority: "normal" });
      toast({ title: "Support request sent", description: "It's now in the DriveMetric support inbox." });
      await loadRecent();
    } catch (e) {
      toast({ title: "Could not send request", description: e?.message || "Try again.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-12">
      <div className="bg-black text-white rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-2">
          <MessageSquare className="w-8 h-8" />
          <h1 className="text-3xl font-black">DriveMetric Support</h1>
        </div>
        <p className="text-slate-300 text-sm">Account issue, billing question, bug or idea — send it straight into the platform inbox.</p>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>Category</Label>
              <select
                className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                <option value="technical">Technical issue</option>
                <option value="account">Account / access</option>
                <option value="billing">Billing</option>
                <option value="feature">Feature request</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <Label>Priority</Label>
              <select
                className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent / blocking work</option>
              </select>
            </div>
          </div>

          <div>
            <Label>Subject</Label>
            <Input
              className="mt-1"
              placeholder="Short summary"
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              maxLength={120}
            />
          </div>

          <div>
            <Label>What happened?</Label>
            <textarea
              className="mt-1 w-full min-h-[150px] rounded-xl border border-input bg-background px-3 py-3 text-sm resize-y"
              placeholder="Tell us what you were trying to do, what happened, and what you expected."
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              maxLength={4000}
            />
          </div>

          <Button className="w-full gap-2" onClick={submit} disabled={sending || !form.message.trim()}>
            <Send className="w-4 h-4" />
            {sending ? "Sending..." : "Send support request"}
          </Button>

          <p className="text-xs text-slate-400 text-center">
            Your account email and dealership are attached automatically so support can diagnose access issues faster.
          </p>
        </CardContent>
      </Card>

      {recent.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-black uppercase tracking-wide text-slate-400">Your recent requests</div>
          {recent.map((r) => (
            <Card key={r.id}>
              <CardContent className="p-4 flex items-start gap-3">
                <CheckCircle2 className={`w-4 h-4 mt-0.5 ${r.status === "resolved" ? "text-emerald-500" : "text-slate-300"}`} />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm">{r.subject || r.category}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{r.status?.replace("_", " ")} · {r.created_date ? new Date(r.created_date).toLocaleDateString() : ""}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
