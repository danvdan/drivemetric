import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Link } from "react-router-dom";
import { ArrowLeft, Sparkles, Users, CreditCard, BarChart3, Rocket, LifeBuoy } from "lucide-react";
import MetricsOverview from "@/components/platform/MetricsOverview";
import AIAnalysisPanel from "@/components/platform/AIAnalysisPanel";
import UsersPanel from "@/components/platform/UsersPanel";
import BillingPanel from "@/components/platform/BillingPanel";
import LaunchReadinessPanel from "@/components/platform/LaunchReadinessPanel";
import SupportPanel from "@/components/platform/SupportPanel";

export default function PlatformDashboard() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await base44.functions.invoke("getPlatformMetrics", {});
      const data = res?.data || res;
      if (data?.error) setError(data.error);
      else setMetrics(data);
    } catch (e) {
      setError(e?.message || "Failed to load metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="bg-white dark:bg-slate-900 border-b dark:border-slate-800 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Back to app
          </Link>
          <span className="font-black text-base dark:text-white">DriveMetric Platform</span>
          <span className="ml-auto text-xs text-slate-400 hidden sm:block">{user?.email}</span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-7 h-7 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <Tabs defaultValue="launch" className="space-y-4">
            <TabsList className="grid grid-cols-3 sm:grid-cols-6 w-full max-w-3xl h-auto">
              <TabsTrigger value="launch"><Rocket className="w-4 h-4 mr-1.5" />Launch</TabsTrigger>
              <TabsTrigger value="overview"><BarChart3 className="w-4 h-4 mr-1.5" />Overview</TabsTrigger>
              <TabsTrigger value="ai"><Sparkles className="w-4 h-4 mr-1.5" />AI</TabsTrigger>
              <TabsTrigger value="users"><Users className="w-4 h-4 mr-1.5" />Users</TabsTrigger>
              <TabsTrigger value="billing"><CreditCard className="w-4 h-4 mr-1.5" />Billing</TabsTrigger>
              <TabsTrigger value="support"><LifeBuoy className="w-4 h-4 mr-1.5" />Support</TabsTrigger>
            </TabsList>
            <TabsContent value="launch"><LaunchReadinessPanel /></TabsContent>
            <TabsContent value="overview">
              {error ? <div className="p-4 rounded-xl bg-destructive/10 text-destructive text-sm">{error}</div> : <MetricsOverview metrics={metrics} onRefresh={load} />}
            </TabsContent>
            <TabsContent value="ai"><AIAnalysisPanel /></TabsContent>
            <TabsContent value="users"><UsersPanel /></TabsContent>
            <TabsContent value="billing"><BillingPanel /></TabsContent>
            <TabsContent value="support"><SupportPanel /></TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  );
}