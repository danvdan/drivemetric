import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

/**
 * Admin-only: merges duplicate salesperson identities.
 *
 * 1. Reassigns ALL records (sales, submissions, insights, coaching replies,
 *    attack plan reviews) from each duplicate NAME variant to the canonical name.
 * 2. Re-links user accounts whose salesperson_name matches any duplicate name
 *    (or the canonical name with different casing) to the canonical name.
 * 3. Deactivates duplicate TeamMember records that share the same name
 *    (keeps the most recently created one).
 *
 * Body: { canonicalName: string, duplicateNames?: string[] }
 * duplicateNames may be empty when all records share the same name but
 * exist as duplicates (e.g., two team-member entries with different emails).
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json();
    const canonicalName = body.canonicalName ? String(body.canonicalName).trim() : null;
    const duplicateNames = Array.isArray(body.duplicateNames)
      ? body.duplicateNames.map((n) => String(n).trim()).filter((n) => n && n.toLowerCase() !== (canonicalName || '').toLowerCase())
      : [];

    if (!canonicalName) {
      return Response.json({ error: 'canonicalName is required' }, { status: 400 });
    }

    const svc = base44.asServiceRole;
    const canonicalLower = canonicalName.toLowerCase();
    const summary = { name_merges: [], users_canonicalized: 0, team_members_deactivated: 0 };

    // 1. Reassign entity records for each duplicate name variant
    for (const dupName of duplicateNames) {
      const entry = { duplicate_name: dupName, sales: 0, submissions: 0, insights: 0, replies: 0, reviews: 0 };

      entry.sales = (await svc.entities.CarSale.updateMany(
        { salesperson: dupName },
        { $set: { salesperson: canonicalName } }
      )).updated || 0;

      entry.submissions = (await svc.entities.EndOfDaySubmission.updateMany(
        { salesperson: dupName },
        { $set: { salesperson: canonicalName } }
      )).updated || 0;

      entry.insights = (await svc.entities.SalespersonInsight.updateMany(
        { salesperson: dupName },
        { $set: { salesperson: canonicalName } }
      )).updated || 0;

      entry.replies = (await svc.entities.CoachingReply.updateMany(
        { team_member_name: dupName },
        { $set: { team_member_name: canonicalName } }
      )).updated || 0;

      entry.reviews = (await svc.entities.AttackPlanReview.updateMany(
        { team_member_name: dupName },
        { $set: { team_member_name: canonicalName } }
      )).updated || 0;

      summary.name_merges.push(entry);
    }

    // 2. Re-link user accounts whose salesperson_name matches a DUPLICATE name
    //    (does NOT normalize casing of users already on the canonical name —
    //    RLS does exact case-sensitive matching, so changing casing without
    //    updating every record would hide the user's data from them)
    const allUsers = await svc.entities.User.list();
    const dupLowers = duplicateNames.map((n) => n.toLowerCase());

    for (const u of allUsers) {
      const spn = (u.salesperson_name || '').trim();
      const spnLower = spn.toLowerCase();
      if (dupLowers.includes(spnLower)) {
        await svc.entities.User.update(u.id, { salesperson_name: canonicalName });
        summary.users_canonicalized++;
      }
    }

    // 3. Deactivate duplicate TeamMember records (keep most recently created)
    const teamMembers = await svc.entities.TeamMember.list('-created_date', 200);
    const matchingMembers = teamMembers.filter((m) => {
      const mn = (m.full_name || '').trim().toLowerCase();
      return mn === canonicalLower || duplicateNames.some((dn) => dn.toLowerCase() === mn);
    });

    // Keep the first (most recent), deactivate the rest
    for (let i = 1; i < matchingMembers.length; i++) {
      await svc.entities.TeamMember.update(matchingMembers[i].id, { active: false });
      summary.team_members_deactivated++;
    }

    return Response.json({ success: true, canonicalName, summary });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});