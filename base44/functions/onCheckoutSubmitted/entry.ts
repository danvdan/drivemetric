import { createClientFromRequest } from 'npm:@base44/sdk@0.8.38';
import { localDateString } from '../../shared/localDate.ts';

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

    // Authorization: verify the caller is allowed to submit for this salesperson.
    // Non-admins may only submit for their own salesperson_name; admins may
    // submit for any salesperson within their own dealership. This prevents
    // cross-tenant coaching-reply injection.
    const isAdmin = user.role === 'admin';
    const callerName = (user.salesperson_name || '').trim().toLowerCase();
    const subName = (submission.salesperson || '').trim().toLowerCase();
    const callerDealership = user.dealership_id || null;
    const subDealership = submission.dealership_id || callerDealership;

    if (!isAdmin && (!callerName || callerName !== subName)) {
      return Response.json({ error: 'Not authorized to submit for this salesperson' }, { status: 403 });
    }
    if (callerDealership && subDealership && subDealership !== callerDealership) {
      return Response.json({ error: 'Not authorized to submit for this dealership' }, { status: 403 });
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

    // Save as an in-app CoachingReply (only schema-defined fields) so it shows
    // as a notification on the rep's dashboard. user_id lets the notification
    // match reliably by id, not just by name.
    const today = localDateString();
    const tip = (coaching && (coaching.tip || coaching.subject)) || 'Reach out to your manager about today\'s roadblock before your first call tomorrow.';
    await base44.asServiceRole.entities.CoachingReply.create({
      dealership_id: callerDealership || subDealership || null,
      user_id: submission.user_id || null,
      team_member_name: submission.salesperson,
      checkout_id: submission.id || null,
      message: tip,
      status: 'sent',
      sent_date: today,
    });

    return Response.json({ success: true, saved: true, salesperson: submission.salesperson });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});