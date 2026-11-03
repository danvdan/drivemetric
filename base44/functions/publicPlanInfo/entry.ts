import { createClientFromRequest } from 'npm:@base44/sdk@0.8.57';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const configs = await base44.asServiceRole.entities.PlatformConfig.list('-updated_date', 5);
    const cfg = configs?.[0] || null;
    return Response.json({
      billing_enabled: cfg?.billing_enabled === true,
      dealer_amount: Number(cfg?.dealer_amount || 0),
      individual_amount: Number(cfg?.individual_amount || 0),
      currency: 'USD',
      interval: 'month',
      trial_days: 14,
    });
  } catch (error) {
    return Response.json({
      billing_enabled: true,
      dealer_amount: 0,
      individual_amount: 0,
      currency: 'USD',
      interval: 'month',
      trial_days: 14,
    });
  }
}
