import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Reconciles a salesperson's active coaching commitments against a just-submitted
// daily checkout. No LLM — pure comparison logic. Called from the frontend after a
// submission is saved.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const submission = body.submission || body;
    if (!submission || !submission.salesperson) {
      return Response.json({ skipped: true, reason: 'No submission data' });
    }

    const subDealership = submission.dealership_id || null;
    const callerDealership = user.dealership_id || null;
    const isAdmin = user.role === 'admin';

    // Strict dealership isolation: caller must belong to the same dealership as the submission.
    if (callerDealership && subDealership && subDealership !== callerDealership) {
      return Response.json({ error: 'Not authorized for this dealership' }, { status: 403 });
    }
    if (!isAdmin && !callerDealership) {
      return Response.json({ error: 'No dealership associated with this account' }, { status: 403 });
    }

    const targetDealership = subDealership || callerDealership;
    const targetUserId = submission.user_id || null;
    const subDate = submission.date;

    // Fetch active, pending commitments for this rep. Service role bypasses RLS;
    // we scope by dealership_id + user_id (or salesperson) to stay within the tenant.
    const all = await base44.asServiceRole.entities.CoachMemory.filter({ dealership_id: targetDealership }, '-coaching_date', 200);
    const firstName = (submission.salesperson || '').split(' ')[0].toLowerCase();
    const mine = all.filter(m => {
      if (m.dealership_id !== targetDealership) return false;
      if (targetUserId && m.user_id === targetUserId) return true;
      const sp = (m.salesperson || '').toLowerCase().trim();
      return sp === (submission.salesperson || '').toLowerCase() || sp === firstName;
    });

    const active = mine.filter(m =>
      m.active !== false &&
      (m.result_status || 'pending') === 'pending' &&
      m.memory_type === 'commitment' &&
      (!m.due_date || m.due_date <= subDate)
    );

    // Units sold today come from non-voided CarSale records (the source of truth),
    // NOT the soldCarToday boolean. The boolean is only a yes/no signal.
    const daySales = await base44.asServiceRole.entities.CarSale.filter(
      { dealership_id: targetDealership, date: subDate }
    );
    const unitsSold = daySales.filter(s =>
      !s.voided &&
      (s.salesperson || '').toLowerCase().trim() === (submission.salesperson || '').toLowerCase().trim()
    ).length;

    // Metric → actual value from the submission
    function actualFor(metric) {
      switch (metric) {
        case 'calls':
        case 'outbound_calls':
        case 'follow_ups':
          return Number(submission.callsMade) || 0;
        case 'appointments':
          return Number(submission.appointmentsBooked) || 0;
        case 'test_drives':
          return Number(submission.testDrives) || 0;
        case 'hot_followups':
          return submission.hotCustomersFollowedUp ? 1 : 0;
        case 'sold':
          return unitsSold;
        case 'trial_close':
        case 'other':
        default:
          return null; // not measurable from a checkout — leave pending
      }
    }

    let reconciled = 0;
    for (const m of active) {
      const actual = actualFor(m.target_metric);
      if (actual === null) continue; // skip unmeasurable commitments

      const target = m.target_value || 0;
      let status;
      if (target <= 1) {
        status = actual >= target ? 'achieved' : 'missed';
      } else {
        if (actual >= target) status = 'achieved';
        else if (actual >= Math.ceil(target * 0.5)) status = 'partially_achieved';
        else status = 'missed';
      }

      await base44.asServiceRole.entities.CoachMemory.update(m.id, {
        result_value: actual,
        result_status: status,
        active: false,
        notes: (m.notes ? m.notes + ' ' : '') + `Reconciled ${subDate}: ${actual}/${target}.`,
      });
      reconciled++;
    }

    // If the rep sold today, record a lightweight win memory (deduped per day),
    // with the real unit count from non-voided CarSale records.
    let winCreated = false;
    if (unitsSold > 0) {
      const existingWin = mine.find(m =>
        m.memory_type === 'win' &&
        m.coaching_date === subDate
      );
      if (!existingWin) {
        await base44.asServiceRole.entities.CoachMemory.create({
          dealership_id: targetDealership,
          user_id: (mine[0] && mine[0].user_id) || targetUserId || null,
          salesperson: submission.salesperson,
          coaching_date: subDate,
          memory_type: 'win',
          commitment: `Sold ${unitsSold} car${unitsSold > 1 ? 's' : ''}`,
          target_metric: 'sold',
          target_value: unitsSold,
          result_value: unitsSold,
          result_status: 'achieved',
          active: false,
          source_type: 'reconciliation',
        });
        winCreated = true;
      }
    }

    return Response.json({
      success: true,
      reconciled,
      winCreated,
      salesperson: submission.salesperson,
    });
  } catch (error) {
    console.error('reconcileCommitments error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}