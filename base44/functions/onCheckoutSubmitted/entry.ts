import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    // Entity automation payload: { event, data: {submission fields} }
    const submission = body.data || body;

    if (!submission || !submission.salesperson) {
      return Response.json({ skipped: true, reason: 'No submission data' });
    }

    // Only trigger when the rep flagged a roadblock or needs manager help
    const hasObjections = submission.objections && submission.objections.trim().length > 0;
    const needsHelp = submission.managerHelpNeeded === true;

    if (!hasObjections && !needsHelp) {
      return Response.json({ skipped: true, reason: 'No objections or help requested' });
    }

    // Generate a targeted, actionable coaching tip based on their specific roadblock
    const prompt = `You are an elite automotive sales coach. A salesperson just submitted their end-of-day report and flagged a roadblock. Provide a specific, actionable coaching tip to help them overcome this challenge tomorrow.

SALESPERSON: ${submission.salesperson}
DATE: ${submission.date}
DAILY SCORE: ${submission.score || 'N/A'}
CALLS MADE: ${submission.callsMade || 0}
APPOINTMENTS BOOKED: ${submission.appointmentsBooked || 0}
TEST DRIVES: ${submission.testDrives || 0}
SOLD TODAY: ${submission.soldCarToday ? 'Yes' : 'No'}
PRODUCTIVE RATING: ${submission.productiveRating}

REPORTED OBJECTIONS / ROADBLOCKS:
${submission.objections || 'None reported'}

MANAGER HELP NEEDED: ${submission.managerHelpNeeded ? 'Yes' : 'No'}

TOMORROW'S ATTACK PLAN:
${submission.tomorrowAttackPlan || 'Not specified'}

Generate:
- subject: A short, punchy headline (max 6 words) that will grab their attention
- tip: A concrete coaching tip, 2-3 sentences max, that directly addresses their specific objection. Be encouraging but honest. Tell them exactly what to do differently tomorrow.`;

    const coaching = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: {
          subject: { type: 'string' },
          tip: { type: 'string' }
        }
      }
    });

    // Save as an in-app CoachingReply so it shows as a notification on their dashboard
    const today = new Date().toISOString().split('T')[0];
    await base44.asServiceRole.entities.CoachingReply.create({
      dealership_id: submission.dealership_id || user.dealership_id || null,
      team_member_name: submission.salesperson,
      checkout_id: submission.id || null,
      checkout_date: submission.date || today,
      subject: coaching.subject,
      message: coaching.tip,
      coaching_type: 'objection_help',
      status: 'sent',
      sent_date: today,
    });

    return Response.json({ success: true, saved: true, salesperson: submission.salesperson });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});