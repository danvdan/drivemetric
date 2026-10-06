import { base44 } from "@/api/base44Client";
import { localDateString } from "@/lib/localDate";

function safeContext(context) {
  if (!context) return "";
  if (typeof context === "string") return context.slice(0, 1000);
  try {
    return JSON.stringify(context).slice(0, 1000);
  } catch {
    return "";
  }
}

// Fire-and-forget product usage tracking. Tracking must never block the sales workflow.
export async function trackUsage(user, eventType, context = "") {
  if (!user?.id || !user?.dealership_id || !eventType) return;
  try {
    await base44.entities.UsageEvent.create({
      dealership_id: user.dealership_id,
      user_id: user.id,
      salesperson: user.salesperson_name || user.full_name || "",
      date: localDateString(),
      occurred_at: new Date().toISOString(),
      event_type: eventType,
      context: safeContext(context),
    });
  } catch (error) {
    console.warn("Usage tracking skipped:", eventType, error);
  }
}

export function trackUsageOnce(user, eventType, context = "") {
  if (!user?.id || !eventType) return;
  const key = `drivemetric:usage:${user.id}:${localDateString()}:${eventType}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // sessionStorage can be unavailable in hardened/private contexts; tracking still works.
  }
  void trackUsage(user, eventType, context);
}
