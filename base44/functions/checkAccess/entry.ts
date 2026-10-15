import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

/**
 * Central DriveMetric entitlement check.
 *
 * Access is granted when:
 * 1) the user's dealership is explicitly marked as a free pilot/test dealership, OR
 * 2) the user's dealership has an active/trialing subscription.
 *
 * Platform owner access is always allowed.
 */
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const configs = await base44.asServiceRole.entities.PlatformConfig.list('-updated_date', 5);
    const config = configs?.[0] || null;
    const billingEnabled = config?.billing_enabled === true;
    const pilotIds = Array.isArray(config?.pilot_dealership_ids) ? config.pilot_dealership_ids : [];

    if (user.is_platform_owner === true) {
      return Response.json({
        allowed: true,
        access_mode: 'platform_owner',
        billing_enabled: billingEnabled,
      });
    }

    let dealershipId = user.dealership_id || null;
    let userRepaired = false;

    // Self-heal legacy pilot users that are explicitly linked to a TeamMember but
    // still carry an old/wrong dealership_id on the User record.
    const linkedMembers = await base44.asServiceRole.entities.TeamMember.filter({ user_id: user.id });
    const linkedMember = linkedMembers?.find((m) => m.active !== false) || null;
    if (linkedMember?.dealership_id && pilotIds.includes(linkedMember.dealership_id) && dealershipId !== linkedMember.dealership_id) {
      await base44.asServiceRole.entities.User.update(user.id, {
        dealership_id: linkedMember.dealership_id,
        salesperson_name: linkedMember.full_name || user.salesperson_name || '',
      });
      dealershipId = linkedMember.dealership_id;
      userRepaired = true;
    }

    if (!dealershipId) {
      return Response.json({
        allowed: false,
        access_mode: 'unlinked',
        reason: 'no_dealership',
        billing_enabled: billingEnabled,
      });
    }

    if (pilotIds.includes(dealershipId)) {
      return Response.json({
        allowed: true,
        access_mode: 'pilot',
        dealership_id: dealershipId,
        billing_enabled: billingEnabled,
        user_repaired: userRepaired,
      });
    }

    const subscriptions = await base44.asServiceRole.entities.Subscription.filter({ dealership_id: dealershipId });
    const valid = subscriptions
      .filter((s) => s.status === 'active' || s.status === 'trialing')
      .sort((a, b) => String(b.updated_date || b.created_date || '').localeCompare(String(a.updated_date || a.created_date || '')))[0] || null;

    if (valid) {
      return Response.json({
        allowed: true,
        access_mode: valid.plan || 'subscription',
        dealership_id: dealershipId,
        subscription_status: valid.status,
        subscription_id: valid.id,
        billing_enabled: billingEnabled,
      });
    }

    return Response.json({
      allowed: false,
      access_mode: 'subscription_required',
      reason: 'no_active_subscription',
      dealership_id: dealershipId,
      billing_enabled: billingEnabled,
    });
  } catch (error) {
    console.error('checkAccess error:', error?.message);
    return Response.json({ error: error?.message || 'Unable to check access' }, { status: 500 });
  }
}
