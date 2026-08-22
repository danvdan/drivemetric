import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { gatherPlatformMetrics } from '../../shared/platformMetrics.ts';

/**
 * Platform owner only. On-demand AI analysis of current platform health:
 * gathers metrics, builds a prompt, and returns a structured insight report.
 */
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!user.is_platform_owner) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const m = await gatherPlatformMetrics(base44);

    const dealerList = m.dealerships
      .map((d) => `- ${d.name} (${d.brand || 'n/a'}): ${d.subsActive} active sub, ${d.submissions14d} checkouts last 14d, last activity ${d.lastActivity || 'none'}, status ${d.subStatus}`)
      .join('\n');

    const prompt = `You are a SaaS business analyst reviewing the DriveMetric platform (an end-of-day checkout and performance app for automotive sales teams) for the owner. Provide a sharp, data-driven executive analysis — no fluff.

PLATFORM SNAPSHOT:
- Total users: ${m.totals.users} (${m.roleCounts.owner} owner, ${m.roleCounts.admin} admins, ${m.roleCounts.user} users)
- Active dealerships: ${m.totals.dealerships}
- Active subscriptions: ${m.totals.activeSubscriptions} (${m.totals.dealerSubs} dealer @ $199, ${m.totals.individualSubs} individual @ $29)
- Monthly recurring revenue (MRR): $${m.totals.mrr}
- New signups: ${m.totals.newSignups7} last 7 days, ${m.totals.newSignups30} last 30 days
- Checkouts submitted (last 30d): ${m.totals.totalSubmissions30d}
- Past-due subscriptions: ${m.totals.pastDue}

DEALERSHIPS:
${dealerList || 'None'}

CHURN SIGNALS:
${m.churnSignals.length ? m.churnSignals.map((c) => `- ${c.name}: ${c.reason}`).join('\n') : 'None detected'}

RECENT SUBSCRIPTION CHANGES:
${m.recentSubscriptions.map((s) => `- ${s.user || 'Unknown'}: ${s.plan} (${s.status})`).join('\n') || 'None'}

Return a JSON report with:
- growthSummary: 2-3 sentences on user and revenue momentum
- revenueObservations: 2-3 sentences on MRR health and plan mix
- atRiskDealers: array of { name, reason } for dealers needing attention (max 5)
- recommendedActions: array of 3-5 concrete next steps the owner should take this week`;

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: {
          growthSummary: { type: 'string' },
          revenueObservations: { type: 'string' },
          atRiskDealers: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                reason: { type: 'string' },
              },
            },
          },
          recommendedActions: {
            type: 'array',
            items: { type: 'string' },
          },
        },
      },
    });

    return Response.json({ analysis: result });
  } catch (error) {
    console.error('analyzePlatform error', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}