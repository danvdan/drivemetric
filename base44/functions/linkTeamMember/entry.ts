import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

/**
 * Onboarding helper: links a newly-logged-in non-admin user to a TeamMember.
 * Runs as service role so it can read TeamMember records even though the user
 * has no dealership_id yet (RLS would otherwise return an empty list).
 *
 * 1. If `pickName` is provided, link the user to that team member by full_name.
 * 2. Otherwise, try to auto-match by login email.
 * 3. If no match, return the active roster so the user can pick manually.
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body = {};
    try { body = await req.json(); } catch (_) { /* empty body is fine */ }
    const pickName = body.pickName ? String(body.pickName).trim() : null;

    const email = (user.email || '').trim().toLowerCase();

    // Fetch active team members (service role bypasses RLS)
    const [allMembers, platformConfigs] = await Promise.all([
      base44.asServiceRole.entities.TeamMember.list('-created_date', 200),
      base44.asServiceRole.entities.PlatformConfig.list('-updated_date', 5),
    ]);
    const activeMembers = allMembers.filter((m) => m.active !== false);
    // Billing is an explicit DriveMetric switch. Stripe subscription state does not
    // control onboarding because paused/canceled subscriptions can otherwise still
    // leave unmatched users trapped on a card-entry screen.
    const billingEnabled = platformConfigs[0]?.billing_enabled === true;

    // Security: only allow a user to adopt a TeamMember identity when the member's
    // email matches the caller's verified login email. This prevents cross-tenant
    // roster exposure and identity adoption of unclaimed salespeople.
    const memberByEmail = activeMembers.find(
      (m) => (m.email || '').trim().toLowerCase() === email
    ) || null;

    let linkedMember = null;

    if (pickName) {
      // Manual selection: only allowed if the picked member's email matches the caller's email
      const candidate = activeMembers.find(
        (m) => (m.full_name || '').trim().toLowerCase() === pickName.toLowerCase()
      ) || null;
      if (candidate && memberByEmail && candidate.id === memberByEmail.id) {
        linkedMember = candidate;
      } else {
        return Response.json({
          linked: false,
          error: 'unverified_pick',
          message: 'For security, you can only link to the team member whose email matches your login email. Please ask your manager to add your email to your team member record, or to invite you.',
          billing_enabled: billingEnabled,
        });
      }
    } else {
      // Auto-link by verified email
      linkedMember = memberByEmail;
    }

    if (linkedMember) {
      // Prevention: check if another user already claimed this salesperson name
      const existingUsers = await base44.asServiceRole.entities.User.list('-created_date', 200);
      const claimedBy = existingUsers.find(
        (u) => u.id !== user.id &&
          (u.salesperson_name || '').trim().toLowerCase() === linkedMember.full_name.trim().toLowerCase()
      );
      if (claimedBy) {
        return Response.json({
          linked: false,
          error: 'name_already_claimed',
          message: `"${linkedMember.full_name}" is already linked to another user account (${claimedBy.email}). Please contact your manager to resolve this.`,
          billing_enabled: billingEnabled,
        });
      }

      await Promise.all([
        base44.auth.updateMe({
          salesperson_name: linkedMember.full_name,
          dealership_id: linkedMember.dealership_id,
        }),
        base44.asServiceRole.entities.TeamMember.update(linkedMember.id, {
          user_id: user.id,
        }),
      ]);
      return Response.json({
        linked: true,
        member: {
          full_name: linkedMember.full_name,
          dealership_id: linkedMember.dealership_id,
          role: linkedMember.role,
        },
      });
    }

    // No verified email match — do NOT expose the cross-tenant roster.
    return Response.json({
      linked: false,
      roster: [],
      message: 'We could not auto-link your account. Please ask your manager to add your email to your team member record, or to invite you.',
      billing_enabled: billingEnabled,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});