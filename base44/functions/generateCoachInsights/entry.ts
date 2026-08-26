import { createClientFromRequest } from 'npm:@base44/sdk@0.8.39';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const isAdmin = user.role === 'admin';

    // Non-admin users can only generate insights for their own salesperson name
    // and dealership — body-supplied values are ignored to prevent cross-tenant access.
    const targetSalesperson = isAdmin ? (body.salesperson || null) : (user.salesperson_name || null);
    // Always scope to the caller's own dealership — never trust body.dealership_id,
    // which would allow cross-tenant access to another dealership's data.
    const dealershipId = user.dealership_id || null;
    if (!dealershipId) {
      return Response.json({ error: 'No dealership associated with this account' }, { status: 403 });
    }

    // Fetch active team members for this dealership
    const teamMembers = await base44.asServiceRole.entities.TeamMember.filter({ dealership_id: dealershipId });
    const activeMembers = teamMembers.filter(m => m.active !== false);

    // Build lookups: lowercase first name → full name, lowercase full name → full name
    const memberByFirstName = {};
    const memberByFullName = {};
    for (const m of activeMembers) {
      const fullName = m.full_name;
      if (!fullName) continue;
      const firstName = fullName.split(' ')[0];
      memberByFullName[fullName.toLowerCase().trim()] = fullName;
      // Only set first-name mapping if not already taken (avoid collisions)
      const firstNameKey = firstName.toLowerCase().trim();
      if (!memberByFirstName[firstNameKey]) memberByFirstName[firstNameKey] = fullName;
    }

    // Match a submission salesperson to a team member's full name (case-insensitive, first-name aware)
    function matchMember(subName) {
      const lower = (subName || '').toLowerCase().trim();
      if (!lower) return null;
      if (memberByFullName[lower]) return memberByFullName[lower];
      if (memberByFirstName[lower]) return memberByFirstName[lower];
      return null;
    }

    // Fetch all users to look up user_id AND salesperson_name by various name forms (for RLS)
    const allUsers = await base44.asServiceRole.entities.User.list('-created_date', 200);
    const userIdByName = {};
    const userIdByFirstName = {};
    const salespersonNameByUserId = {};  // user_id → exact salesperson_name (for RLS match)
    for (const u of allUsers) {
      if (u.salesperson_name) {
        const lower = u.salesperson_name.toLowerCase().trim();
        if (!userIdByName[lower]) userIdByName[lower] = u.id;
        const firstName = u.salesperson_name.split(' ')[0].toLowerCase().trim();
        if (!userIdByFirstName[firstName]) userIdByFirstName[firstName] = u.id;
        salespersonNameByUserId[u.id] = u.salesperson_name;
      }
    }

    function lookupUserId(fullName) {
      const lower = (fullName || '').toLowerCase().trim();
      if (userIdByName[lower]) return userIdByName[lower];
      const firstName = lower.split(' ')[0];
      if (userIdByFirstName[firstName]) return userIdByFirstName[firstName];
      return null;
    }

    // Fetch last 14 days of submissions
    const all = await base44.asServiceRole.entities.EndOfDaySubmission.list('-date', 500);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 13);
    const cutoffStr = cutoff.toISOString().split('T')[0];

    const recent = all.filter(s =>
      s.date >= cutoffStr &&
      s.dealership_id === dealershipId
    );

    // Group by matched team member full name
    const grouped = {};
    for (const s of recent) {
      const matchedName = matchMember(s.salesperson);
      if (!matchedName) continue;
      if (targetSalesperson && matchedName !== targetSalesperson && s.salesperson !== targetSalesperson) continue;
      if (!grouped[matchedName]) grouped[matchedName] = [];
      grouped[matchedName].push(s);
    }

    // Units sold come from non-voided CarSale records (source of truth), not soldCarToday.
    const allSales = await base44.asServiceRole.entities.CarSale.list('-date', 500);
    const salesByMember = {};
    for (const sale of allSales) {
      if (sale.voided) continue;
      if (sale.dealership_id !== dealershipId) continue;
      if (sale.date < cutoffStr) continue;
      const member = matchMember(sale.salesperson);
      if (!member) continue;
      if (targetSalesperson && member !== targetSalesperson && sale.salesperson !== targetSalesperson) continue;
      salesByMember[member] = (salesByMember[member] || 0) + 1;
    }

    const today = new Date().toISOString().split('T')[0];
    const results = [];

    for (const [salesperson, subs] of Object.entries(grouped)) {
      if (subs.length < 1) continue;

      const last7 = subs.filter(s => {
        const d = new Date(); d.setDate(d.getDate() - 6);
        return s.date >= d.toISOString().split('T')[0];
      });

      const avgScore = last7.length > 0
        ? Math.round(last7.reduce((a, s) => a + (Number(s.score) || 0), 0) / last7.length)
        : 0;

      const totalCalls = subs.reduce((a, s) => a + (Number(s.callsMade) || 0), 0);
      const totalAppts = subs.reduce((a, s) => a + (Number(s.appointmentsBooked) || 0), 0);
      const totalDrives = subs.reduce((a, s) => a + (Number(s.testDrives) || 0), 0);
      const totalSold = salesByMember[salesperson] || 0;
      const daysActive = last7.length;
      const checklistPct = subs.length > 0
        ? Math.round((subs.filter(s => s.tasksCompleted).length / subs.length) * 100)
        : 0;
      const hotFollowupPct = subs.length > 0
        ? Math.round((subs.filter(s => s.hotCustomersFollowedUp).length / subs.length) * 100)
        : 0;
      const objections = subs.filter(s => s.objections).map(s => s.objections).join(' | ');
      const recentScores = subs.slice(0, 7).map(s => s.score || 0);

      const prompt = `You are an elite automotive sales coach. Analyze this salesperson's performance data and deliver sharp, personalized, actionable insights. Be direct and specific — no fluff, no generic advice.

SALESPERSON: ${salesperson}
PERIOD: Last 14 days (${subs.length} submissions)

ACTIVITY SUMMARY:
- Total Calls Made: ${totalCalls} (avg ${Math.round(totalCalls / subs.length)}/day)
- Total Appointments Booked: ${totalAppts} (${totalCalls > 0 ? Math.round((totalAppts / totalCalls) * 100) : 0}% call-to-appt rate)
- Total Test Drives: ${totalDrives}
- Cars Sold: ${totalSold}
- Avg Daily Score: ${avgScore}/100
- Checklist Completion: ${checklistPct}%
- Hot Customer Follow-Up Rate: ${hotFollowupPct}%
- Days Active Last 7: ${daysActive}
- Recent Daily Scores (newest first): ${recentScores.join(', ')}
- Reported Objections/Roadblocks: ${objections || 'None reported'}

Based on this data, generate a tight coaching report with these exact fields:
- headline: One punchy sentence summarizing their status (e.g. "Strong closer, but leaving appointments on the table")
- paceStatus: One of exactly: "On Fire", "On Pace", "Behind", "Struggling"
- callTrend: 1-2 sentences on their call activity — is it consistent? improving? dropping?
- closingStrength: 1-2 sentences on their closing performance — look at sold vs drives vs appts
- topWeakness: The single biggest thing holding them back right now (be specific)
- coachingTip: One concrete, specific action they should take THIS WEEK to improve their numbers

Be honest. If they're underperforming, say so directly with specific numbers. If they're killing it, acknowledge it but still push them higher.`;

      const insight = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            paceStatus: { type: 'string', enum: ['On Fire', 'On Pace', 'Behind', 'Struggling'] },
            callTrend: { type: 'string' },
            closingStrength: { type: 'string' },
            topWeakness: { type: 'string' },
            coachingTip: { type: 'string' }
          }
        }
      });

      const targetUserId = lookupUserId(salesperson);
      // Use the user's exact salesperson_name so RLS data.salesperson === user.salesperson_name matches
      const insightSalesperson = (targetUserId && salespersonNameByUserId[targetUserId]) || salesperson;

      // Delete old insight for this person — by user_id (most reliable) or any name variant
      const existing = targetUserId
        ? await base44.asServiceRole.entities.SalespersonInsight.filter({ user_id: targetUserId })
        : await base44.asServiceRole.entities.SalespersonInsight.filter({ salesperson });
      for (const old of existing) {
        await base44.asServiceRole.entities.SalespersonInsight.delete(old.id);
      }

      const saved = await base44.asServiceRole.entities.SalespersonInsight.create({
        salesperson: insightSalesperson,
        user_id: targetUserId || null,
        dealership_id: dealershipId || subs[0]?.dealership_id || null,
        generatedDate: today,
        headline: insight.headline,
        paceStatus: insight.paceStatus,
        callTrend: insight.callTrend,
        closingStrength: insight.closingStrength,
        topWeakness: insight.topWeakness,
        coachingTip: insight.coachingTip,
        weeklyScore: avgScore,
        daysActiveLastWeek: daysActive
      });

      results.push(saved);
    }

    return Response.json({ success: true, generated: results.length, insights: results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});