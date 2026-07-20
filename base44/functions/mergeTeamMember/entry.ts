import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

/**
 * Admin-only: merges duplicate salesperson identities.
 * Reassigns ALL records (sales, submissions, insights, coaching replies,
 * attack plan reviews) from each duplicate name to the canonical name,
 * re-links affected user accounts, and deactivates duplicate TeamMember records.
 *
 * Body: { canonicalName: string, duplicateNames: string[] }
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

    if (!canonicalName || duplicateNames.length === 0) {
      return Response.json({ error: 'canonicalName and at least one duplicateName are required' }, { status: 400 });
    }

    const svc = base44.asServiceRole;
    const summary = [];

    for (const dupName of duplicateNames) {
      const entry = { duplicate_name: dupName, sales: 0, submissions: 0, insights: 0, replies: 0, reviews: 0, users_relinked: 0, team_members_deactivated: 0 };

      // 1. CarSale
      const salesRes = await svc.entities.CarSale.updateMany(
        { salesperson: dupName },
        { $set: { salesperson: canonicalName } }
      );
      entry.sales = salesRes.updated || 0;

      // 2. EndOfDaySubmission
      const subRes = await svc.entities.EndOfDaySubmission.updateMany(
        { salesperson: dupName },
        { $set: { salesperson: canonicalName } }
      );
      entry.submissions = subRes.updated || 0;

      // 3. SalespersonInsight
      const insightRes = await svc.entities.SalespersonInsight.updateMany(
        { salesperson: dupName },
        { $set: { salesperson: canonicalName } }
      );
      entry.insights = insightRes.updated || 0;

      // 4. CoachingReply
      const replyRes = await svc.entities.CoachingReply.updateMany(
        { team_member_name: dupName },
        { $set: { team_member_name: canonicalName } }
      );
      entry.replies = replyRes.updated || 0;

      // 5. AttackPlanReview
      const reviewRes = await svc.entities.AttackPlanReview.updateMany(
        { team_member_name: dupName },
        { $set: { team_member_name: canonicalName } }
      );
      entry.reviews = reviewRes.updated || 0;

      // 6. Re-link user accounts
      const allUsers = await svc.entities.User.list();
      const dupUsers = allUsers.filter(
        (u) => (u.salesperson_name || '').trim().toLowerCase() === dupName.toLowerCase()
      );
      for (const u of dupUsers) {
        await svc.entities.User.update(u.id, { salesperson_name: canonicalName });
        entry.users_relinked++;
      }

      // 7. Deactivate duplicate TeamMember records
      const teamMembers = await svc.entities.TeamMember.list('-created_date', 200);
      const dupMembers = teamMembers.filter(
        (m) => (m.full_name || '').trim().toLowerCase() === dupName.toLowerCase()
      );
      for (const m of dupMembers) {
        if ((m.full_name || '').trim() !== canonicalName) {
          await svc.entities.TeamMember.update(m.id, { active: false });
          entry.team_members_deactivated++;
        }
      }

      summary.push(entry);
    }

    return Response.json({ success: true, canonicalName, merged: summary });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});