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
    const allMembers = await base44.asServiceRole.entities.TeamMember.list('-created_date', 200);
    const activeMembers = allMembers.filter((m) => m.active !== false);

    let linkedMember = null;

    if (pickName) {
      // Manual selection: match by full_name (case-insensitive)
      linkedMember = activeMembers.find(
        (m) => (m.full_name || '').trim().toLowerCase() === pickName.toLowerCase()
      ) || null;
    } else {
      // Auto-link by email
      linkedMember = activeMembers.find(
        (m) => (m.email || '').trim().toLowerCase() === email
      ) || null;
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
        });
      }

      await base44.auth.updateMe({
        salesperson_name: linkedMember.full_name,
        dealership_id: linkedMember.dealership_id,
      });
      return Response.json({
        linked: true,
        member: {
          full_name: linkedMember.full_name,
          dealership_id: linkedMember.dealership_id,
          role: linkedMember.role,
        },
      });
    }

    // No match — return the roster for manual selection
    return Response.json({
      linked: false,
      roster: activeMembers.map((m) => ({
        full_name: m.full_name,
        dealership_id: m.dealership_id,
        role: m.role,
        avatar_initials: m.avatar_initials,
      })),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});