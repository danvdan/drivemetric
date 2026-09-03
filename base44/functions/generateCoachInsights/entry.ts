import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { localDateString } from '../../shared/localDate.ts';
import { daysOffSetForMember } from '../../shared/workDays.ts';

// Normalize a free-text weakness into a stable category key so rewording the
// same problem (e.g. "call volume is too low" vs "insufficient outbound calls")
// does not create duplicate recurring_weakness records.
function classifyWeakness(text) {
  const t = (text || '').toLowerCase();
  if (/attack plan|plan execution|plan is vague|plan is not specific|plan needs/.test(t)) return 'attack_plan_execution';
  if (/checkout consistency|didn.{0,3}t submit|missed checkout|skipped checkout|not submitting|inconsistent checkout/.test(t)) return 'poor_checkout_consistency';
  if (/follow.?up|not following up|follow up consistency/.test(t)) return 'follow_up_consistency';
  if (/objection|price objection|budget|handling objections|closing technique/.test(t)) return 'objection_handling';
  if (/appointment conversion|appts? from calls|booking appointments|appointments?.{0,15}from/.test(t)) return 'weak_appointment_conversion';
  if (/test drive conversion|test drives?/.test(t)) return 'low_test_drive_conversion';
  if (/call volume|calls?|outbound|dialing|call activity|calling/.test(t)) return 'low_call_volume';
  if (/activity|execution|productivity/.test(t)) return 'low_activity';
  return 'other';
}

// Inline memory formatter (kept short — last 14 days, compact for the LLM).
function formatMemoryContext(memories) {
  if (!memories || memories.length === 0) return '';
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 14);
  const cutoffStr = localDateString(undefined, cutoff);
  const recent = memories
    .filter(m => (m.coaching_date || m.created_date || '') >= cutoffStr)
    .sort((a, b) => (b.coaching_date || '').localeCompare(a.coaching_date || ''));
  if (recent.length === 0) return '';

  const active = recent.filter(m => m.active !== false && (m.result_status || 'pending') === 'pending');
  const resolved = recent.filter(m => m.result_status && m.result_status !== 'pending');
  const wins = recent.filter(m => m.memory_type === 'win' || m.result_status === 'achieved');
  const weaknesses = recent.filter(m => m.memory_type === 'recurring_weakness');

  const lines = [];
  if (active.length) {
    lines.push('ACTIVE COACHING COMMITMENTS (not yet measured):');
    active.slice(0, 5).forEach(m => {
      let line = '- ' + m.commitment;
      if (m.target_value) line += ' (target ' + m.target_value + ' ' + (m.target_metric || '') + ')';
      if (m.due_date) line += ' due ' + m.due_date;
      lines.push(line);
    });
  }
  if (resolved.length) {
    lines.push('RECENT COMMITMENT RESULTS:');
    resolved.slice(0, 6).forEach(m => {
      let line = '- ' + m.commitment + ': ' + m.result_status;
      if (m.result_value != null) line += ' (' + m.result_value + ' ' + (m.target_metric || '') + ')';
      lines.push(line);
    });
  }
  if (weaknesses.length) {
    lines.push('RECURRING WEAKNESSES:');
    weaknesses.slice(0, 3).forEach(m => lines.push('- ' + m.commitment));
  }
  if (wins.length) {
    lines.push('RECENT WINS:');
    wins.slice(0, 3).forEach(m => lines.push('- ' + m.commitment));
  }
  return lines.join('\n');
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const isAdmin = user.role === 'admin';

    const targetSalesperson = isAdmin ? (body.salesperson || null) : (user.salesperson_name || null);
    const dealershipId = user.dealership_id || null;
    if (!dealershipId) {
      return Response.json({ error: 'No dealership associated with this account' }, { status: 403 });
    }

    const teamMembers = await base44.asServiceRole.entities.TeamMember.filter({ dealership_id: dealershipId });
    const activeMembers = teamMembers.filter(m => m.active !== false);
    const memberByName = {};
    for (const m of teamMembers) {
      if (m.full_name) memberByName[m.full_name] = m;
    }

    const memberByFirstName = {};
    const memberByFullName = {};
    for (const m of activeMembers) {
      const fullName = m.full_name;
      if (!fullName) continue;
      const firstName = fullName.split(' ')[0];
      memberByFullName[fullName.toLowerCase().trim()] = fullName;
      const firstNameKey = firstName.toLowerCase().trim();
      if (!memberByFirstName[firstNameKey]) memberByFirstName[firstNameKey] = fullName;
    }

    function matchMember(subName) {
      const lower = (subName || '').toLowerCase().trim();
      if (!lower) return null;
      if (memberByFullName[lower]) return memberByFullName[lower];
      if (memberByFirstName[lower]) return memberByFirstName[lower];
      return null;
    }

    // Service role bypasses RLS — scope the User index to THIS dealership so a
    // salesperson can never be matched to a same-named user at another dealership.
    const allUsers = await base44.asServiceRole.entities.User.list('-created_date', 200);
    const userIdByName = {};
    const userIdByFirstName = {};
    const firstNameCount = {};
    const salespersonNameByUserId = {};
    for (const u of allUsers) {
      if (u.salesperson_name && u.dealership_id === dealershipId) {
        const lower = u.salesperson_name.toLowerCase().trim();
        if (!userIdByName[lower]) userIdByName[lower] = u.id;
        const firstName = u.salesperson_name.split(' ')[0].toLowerCase().trim();
        firstNameCount[firstName] = (firstNameCount[firstName] || 0) + 1;
        if (!userIdByFirstName[firstName]) userIdByFirstName[firstName] = u.id;
        salespersonNameByUserId[u.id] = u.salesperson_name;
      }
    }

    function lookupUserId(fullName) {
      const lower = (fullName || '').toLowerCase().trim();
      if (userIdByName[lower]) return userIdByName[lower];
      const firstName = lower.split(' ')[0];
      // First-name fallback ONLY when unique within this dealership.
      if (userIdByFirstName[firstName] && firstNameCount[firstName] === 1) return userIdByFirstName[firstName];
      return null;
    }

    const all = await base44.asServiceRole.entities.EndOfDaySubmission.filter({ dealership_id: dealershipId }, '-date', 500);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 13);
    const cutoffStr = localDateString(undefined, cutoff);

    const recent = all.filter(s => s.date >= cutoffStr && s.dealership_id === dealershipId);

    const grouped = {};
    for (const s of recent) {
      const matchedName = matchMember(s.salesperson);
      if (!matchedName) continue;
      if (targetSalesperson && matchedName !== targetSalesperson && s.salesperson !== targetSalesperson) continue;
      if (!grouped[matchedName]) grouped[matchedName] = [];
      grouped[matchedName].push(s);
    }

    const allSales = await base44.asServiceRole.entities.CarSale.filter({ dealership_id: dealershipId }, '-date', 500);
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

    // Coaching memory (last 60 records) for AI context — scoped to this dealership.
    const allMemories = await base44.asServiceRole.entities.CoachMemory.filter({ dealership_id: dealershipId }, '-coaching_date', 200);

    // Scheduled days off (explicit + recurring defaults) so the coach never
    // counts an off day as a missed day.
    const dayOffs = await base44.asServiceRole.entities.DayOff.filter({ dealership_id: dealershipId }, '-date', 500);

    const today = localDateString();
    const start7Date = new Date();
    start7Date.setDate(start7Date.getDate() - 6);
    const start7 = localDateString(undefined, start7Date);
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
      // Working days available = calendar days minus scheduled days off
      // (explicit records + recurring defaults from the member profile).
      const member = memberByName[salesperson];
      const offDates7 = member ? daysOffSetForMember(member, dayOffs, start7, today) : new Set();
      const workingDays7 = Math.max(0, 7 - offDates7.size);
      const consistencyPct = workingDays7 > 0 ? Math.round((daysActive / workingDays7) * 100) : 100;
      const checklistPct = subs.length > 0
        ? Math.round((subs.filter(s => s.tasksCompleted).length / subs.length) * 100)
        : 0;
      const hotFollowupPct = subs.length > 0
        ? Math.round((subs.filter(s => s.hotCustomersFollowedUp).length / subs.length) * 100)
        : 0;
      const objections = subs.filter(s => s.objections).map(s => s.objections).join(' | ');
      const recentScores = subs.slice(0, 7).map(s => s.score || 0);

      const targetUserId = lookupUserId(salesperson);
      const memFirstName = salesperson.split(' ')[0].toLowerCase();
      const myMems = allMemories.filter(m =>
        m.dealership_id === dealershipId &&
        (m.user_id === targetUserId ||
          (m.salesperson || '').toLowerCase() === salesperson.toLowerCase() ||
          (m.salesperson || '').toLowerCase() === memFirstName)
      );
      const memoryContext = formatMemoryContext(myMems);

      const prompt = `You are an elite automotive sales coach. Analyze this salesperson's performance data and deliver sharp, personalized, actionable insights. Be direct, specific, numbers-driven and action-oriented. No fluff, no generic motivational advice.

COACHING PERSONALITY:
- Direct and constructive. Encouraging without babying.
- If they keep hitting activity targets but still don't book appointments, coach TECHNIQUE (that's a strategy problem).
- If they don't hit activity targets, do NOT invent new sales strategies — tell them EXECUTION is the issue and give a specific activity fix.
- Judge checkout consistency against WORKING DAYS AVAILABLE, never calendar days. Scheduled days off are not failures — never count them against the rep.
- Never say "Keep pushing", "Stay motivated", or "You've got this" unless paired with a specific measurable action.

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
- Scheduled Days Off Last 7: ${offDates7.size} (NOT missed days)
- Working Days Available Last 7: ${workingDays7}
- Checkout Consistency: ${consistencyPct}% (${daysActive} of ${workingDays7} working days)
- Recent Daily Scores (newest first): ${recentScores.join(', ')}
- Reported Objections/Roadblocks: ${objections || 'None reported'}
${memoryContext ? '\nRECENT COACHING MEMORY (last 14 days):\n' + memoryContext : ''}

Based on this data, generate a tight coaching report with these exact fields:
- headline: One punchy sentence summarizing their status (e.g. "Strong closer, but leaving appointments on the table")
- paceStatus: One of exactly: "On Fire", "On Pace", "Behind", "Struggling"
- callTrend: 1-2 sentences on their call activity — is it consistent? improving? dropping?
- closingStrength: 1-2 sentences on their closing performance — look at sold vs drives vs appts
- topWeakness: The single biggest thing holding them back right now (be specific). If this matches a recurring weakness from the coaching memory, say so.
- coachingTip: One concrete, specific, MEASURABLE action they should take THIS WEEK to improve their numbers (include a number and a deadline).
- commitment: A single measurable commitment you are assigning them for this week, as JSON: { commitment: string, target_metric: one of "calls"|"appointments"|"test_drives"|"hot_followups"|"sold"|"other", target_value: number, due_date: YYYY-MM-DD }. Only include if there is a clear measurable standard to hold them to; otherwise return null.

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
            coachingTip: { type: 'string' },
            commitment: {
              type: 'object',
              properties: {
                commitment: { type: 'string' },
                target_metric: { type: 'string' },
                target_value: { type: 'number' },
                due_date: { type: 'string' }
              }
            }
          }
        }
      });

      const insightSalesperson = (targetUserId && salespersonNameByUserId[targetUserId]) || salesperson;

      // Delete old insight for this person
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

      // Persist the coaching commitment to memory (deduped by commitment text this run).
      const commitment = insight.commitment;
      if (commitment && commitment.commitment && commitment.target_metric && commitment.target_metric !== 'other') {
        const dup = myMems.find(m =>
          m.active !== false &&
          (m.result_status || 'pending') === 'pending' &&
          (m.commitment || '').toLowerCase() === String(commitment.commitment).toLowerCase()
        );
        if (!dup) {
          await base44.asServiceRole.entities.CoachMemory.create({
            dealership_id: dealershipId,
            user_id: targetUserId || null,
            salesperson: insightSalesperson,
            coaching_date: today,
            memory_type: 'commitment',
            commitment: commitment.commitment,
            target_metric: commitment.target_metric,
            target_value: Number(commitment.target_value) || 0,
            due_date: commitment.due_date || today,
            result_status: 'pending',
            source_type: 'coach_read',
            source_id: saved.id || null,
            active: true,
          });
        }
        // Track recurring weakness, normalized by category key so rewording the
        // same problem doesn't spawn duplicate weakness records.
        const weakKey = classifyWeakness(insight.topWeakness);
        const weakDup = weakKey && myMems.find(m =>
          m.memory_type === 'recurring_weakness' &&
          m.active !== false &&
          (m.result_status || 'pending') === 'pending' &&
          (m.weakness_key || '') === weakKey
        );
        if (!weakDup && insight.topWeakness) {
          await base44.asServiceRole.entities.CoachMemory.create({
            dealership_id: dealershipId,
            user_id: targetUserId || null,
            salesperson: insightSalesperson,
            coaching_date: today,
            memory_type: 'recurring_weakness',
            commitment: insight.topWeakness,
            weakness_key: weakKey || 'other',
            result_status: 'pending',
            source_type: 'coach_read',
            source_id: saved.id || null,
            active: true,
          });
        }
      }

      results.push(saved);
    }

    return Response.json({ success: true, generated: results.length, insights: results });
  } catch (error) {
    console.error('generateCoachInsights error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}