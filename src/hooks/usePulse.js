import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { localDateString } from "@/lib/localDate";
import { trackUsageOnce } from "@/lib/usageTracking";

/**
 * useMyPulse — the current salesperson's own DailyPulse for today.
 * Handles create-or-update (only one active pulse per dealership+user+date).
 */
export function useMyPulse(date) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const day = date || localDateString();

  const queryKey = ["dailyPulse", "me", user?.id, day];

  const { data: pulse, isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const all = await base44.entities.DailyPulse.filter({ date: day });
      const mine = all.find((p) => p.user_id === user.id) || all[0];
      return mine || null;
    },
    enabled: !!user?.id,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["dailyPulse"] });

  const upsert = useMutation({
    mutationFn: async ({ values, source = "manual" }) => {
      const now = new Date().toISOString();
      const payload = {
        dealership_id: user.dealership_id,
        user_id: user.id,
        salesperson: user.salesperson_name || "",
        date: day,
        calls: Number(values.calls) || 0,
        appointments: Number(values.appointments) || 0,
        test_drives: Number(values.test_drives) || 0,
        fresh_customers: Number(values.fresh_customers) || 0,
        metrics_updated_at: now,
        confirmed_at: now,
        source,
        last_updated_by: user.id,
      };
      if (pulse?.id) {
        return base44.entities.DailyPulse.update(pulse.id, payload);
      }
      return base44.entities.DailyPulse.create(payload);
    },
    onSuccess: () => {
      invalidate();
      trackUsageOnce(user, "pulse_updated", { date: day });
    },
  });

  const increment = useMutation({
    mutationFn: async ({ field, by = 1, source = "manual" }) => {
      const base = pulse || { calls: 0, appointments: 0, test_drives: 0, fresh_customers: 0 };
      const next = {
        calls: Number(base.calls) || 0,
        appointments: Number(base.appointments) || 0,
        test_drives: Number(base.test_drives) || 0,
        fresh_customers: Number(base.fresh_customers) || 0,
      };
      next[field] = Math.max(0, (next[field] || 0) + by);
      return upsert.mutateAsync({ values: next, source });
    },
    onSuccess: () => invalidate(),
  });

  const confirm = useMutation({
    mutationFn: async () => {
      const now = new Date().toISOString();
      if (pulse?.id) {
        return base44.entities.DailyPulse.update(pulse.id, {
          confirmed_at: now,
          source: "confirmed",
          last_updated_by: user.id,
        });
      }
      return base44.entities.DailyPulse.create({
        dealership_id: user.dealership_id,
        user_id: user.id,
        salesperson: user.salesperson_name || "",
        date: day,
        calls: 0,
        appointments: 0,
        test_drives: 0,
        fresh_customers: 0,
        confirmed_at: now,
        source: "confirmed",
        last_updated_by: user.id,
      });
    },
    onSuccess: () => {
      invalidate();
      trackUsageOnce(user, "pulse_confirmed", { date: day });
    },
  });

  return {
    pulse,
    isLoading,
    updatePulse: upsert.mutateAsync,
    upserting: upsert.isPending,
    quickIncrement: increment.mutateAsync,
    incrementing: increment.isPending,
    confirmPulse: confirm.mutateAsync,
    confirming: confirm.isPending,
  };
}

/**
 * syncPulseFromCheckout — after a checkout is saved, sync the rep's pulse to the
 * final checkout numbers (units_sold recomputed from non-voided CarSale for the day).
 * Called from SubmissionForm onSuccess.
 */
export async function syncPulseFromCheckout({ user, targetUserId, salesperson, date, checkout, unitsToday }) {
  try {
    if (!targetUserId) throw new Error("Cannot sync Pulse without a linked rep user ID.");
    const existing = await base44.entities.DailyPulse.filter({ date });
    const mine = existing.find((p) => p.user_id === targetUserId);
    const now = new Date().toISOString();
    const payload = {
      dealership_id: user.dealership_id,
      user_id: targetUserId,
      salesperson,
      date,
      calls: Number(checkout.callsMade) || 0,
      appointments: Number(checkout.appointmentsBooked) || 0,
      test_drives: Number(checkout.testDrives) || 0,
      fresh_customers: Number(checkout.freshCustomers) || 0,
      units_sold: Number(unitsToday) || 0,
      metrics_updated_at: now,
      confirmed_at: now,
      source: "checkout",
      last_updated_by: user.id,
    };
    if (mine?.id) {
      return base44.entities.DailyPulse.update(mine.id, payload);
    }
    return base44.entities.DailyPulse.create(payload);
  } catch (e) {
    console.error("syncPulseFromCheckout failed:", e);
  }
}

/**
 * useDealershipPulses — all of today's pulses for the manager floor (admin only).
 */
export function useDealershipPulses(date) {
  const { user } = useAuth();
  const dealershipId = user?.dealership_id;
  const day = date || localDateString();

  return useQuery({
    queryKey: ["dailyPulse", "dealership", dealershipId, day],
    queryFn: async () => base44.entities.DailyPulse.filter({ date: day }),
    enabled: !!dealershipId && user?.role === "admin",
  });
}