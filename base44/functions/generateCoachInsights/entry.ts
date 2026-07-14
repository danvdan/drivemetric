import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const targetSalesperson = body.salesperson || null;
    const dealershipId = user.dealership_id || body.dealership_id || null;

    // Fetch active team members for this dealership to scope insights
    const teamMembers = await base44.asServiceRole.entities.TeamMember.filter({ dealership_id: dealershipId });
    const activeNames = new Set(
      teamMembers.filter(m => m.active !== false).map(m => m.full_name)
    );

    // Fetch last 14 days of submissions (filter by dealership)
    const all = await base44.asServiceRole.entities.EndOfDaySubmission.list('-date', 500);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 13);
    const cutoffStr = cutoff.toISOString().split('T')[0];
    const recent = all.filter(s =>
      s.date >= cutoffStr &&
      (!dealershipId || s.dealership_id === dealershipId) &&
      activeNames.has(s.salesperson)
    );

    // Group by salesperson
    const grouped = {};
    for (const s of recent) {
      if (targetSalesperson && s.salesperson !== targetSalesperson) continue;
      if (!grouped[s.salesperson]) grouped[s.salesperson] = [];
      grouped[s.salesperson].push(s);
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
      const totalSold = subs.filter(s => s.soldCarToday).length;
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

      // Delete old insight for this person + dealership
      const existing = await base44.asServiceRole.entities.SalespersonInsight.filter({ salesperson });
      for (const old of existing) {
        await base44.asServiceRole.entities.SalespersonInsight.delete(old.id);
      }

      const saved = await base44.asServiceRole.entities.SalespersonInsight.create({
        salesperson,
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