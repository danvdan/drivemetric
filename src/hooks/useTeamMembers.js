import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

/**
 * Returns active team members for the current dealership.
 * Replaces all hardcoded SALESPEOPLE arrays throughout the app.
 */
export function useTeamMembers({ activeOnly = true } = {}) {
  const { user } = useAuth();
  const dealershipId = user?.dealership_id;

  const { data: members = [], isLoading, refetch } = useQuery({
    queryKey: ["teamMembers", dealershipId, activeOnly],
    queryFn: async () => {
      if (!dealershipId) return [];
      const all = await base44.entities.TeamMember.filter({ dealership_id: dealershipId });
      return activeOnly ? all.filter((m) => m.active !== false) : all;
    },
    enabled: !!dealershipId,
  });

  const names = members.map((m) => m.full_name);
  const byName = Object.fromEntries(members.map((m) => [m.full_name, m]));
  const byUserId = Object.fromEntries(members.filter((m) => m.user_id).map((m) => [m.user_id, m]));

  return { members, names, byName, byUserId, isLoading, refetch };
}

export function useDealershipSettings() {
  const { user } = useAuth();
  const dealershipId = user?.dealership_id;

  const { data: settings, isLoading } = useQuery({
    queryKey: ["dealershipSettings", dealershipId],
    queryFn: async () => {
      if (!dealershipId) return null;
      const rows = await base44.entities.DealershipSettings.filter({ dealership_id: dealershipId });
      return rows[0] || {
        default_daily_call_goal: 20,
        default_daily_appointment_goal: 3,
        default_daily_test_drive_goal: 2,
        default_minimum_daily_score: 60,
        default_monthly_sales_goal: 12,
        checkout_due_time: "18:00",
        reminder_time: "17:00",
        escalation_time: "18:30",
      };
    },
    enabled: !!dealershipId,
  });

  return { settings, isLoading };
}