import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { gatherPlatformMetrics } from '../../shared/platformMetrics.ts';

/**
 * Platform owner only. Returns aggregated company-wide metrics across all
 * dealerships, users, and subscriptions. Read via the service role (cross-tenant).
 */
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!user.is_platform_owner) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const metrics = await gatherPlatformMetrics(base44);
    return Response.json(metrics);
  } catch (error) {
    console.error('getPlatformMetrics error', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}