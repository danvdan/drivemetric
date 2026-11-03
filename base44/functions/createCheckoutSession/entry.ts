import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { secrets } from 'base44:runtime';

/**
 * Creates a Stripe Checkout Session (subscription mode) for the selected plan.
 * Stores the paying user + chosen dealership details in session metadata so the
 * stripeWebhook can provision the workspace after payment succeeds.
 */
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const plan = body.plan === 'individual' ? 'individual' : 'dealer';
    const name = body.name ? String(body.name).trim() : '';
    const managerName = body.managerName ? String(body.managerName).trim() : '';
    const brand = body.brand ? String(body.brand).trim() : '';
    const city = body.city ? String(body.city).trim() : '';
    const province = body.province ? String(body.province).trim() : '';

    if (plan === 'individual' && !managerName) return Response.json({ error: 'Your name is required' }, { status: 400 });

    let cfg = null;
    let priceId = '';
    try {
      const cfgList = await base44.asServiceRole.entities.PlatformConfig.list('-updated_date', 1);
      cfg = cfgList && cfgList[0];
      if (cfg) priceId = plan === 'dealer' ? cfg.dealer_price_id : cfg.individual_price_id;
    } catch (_) { /* fall back to secret */ }

    if (cfg?.billing_enabled !== true) {
      return Response.json({ error: 'Paid onboarding is currently paused.' }, { status: 403 });
    }

    const pilotIds = Array.isArray(cfg?.pilot_dealership_ids) ? cfg.pilot_dealership_ids : [];
    if (user.dealership_id && pilotIds.includes(user.dealership_id)) {
      return Response.json({ error: 'This dealership already has free pilot access. No subscription is required.' }, { status: 400 });
    }

    // A brand-new dealer must name the dealership. An existing workspace that is
    // resubscribing already has its identity, so do not force a duplicate name.
    if (plan === 'dealer' && !name && !user.dealership_id) {
      return Response.json({ error: 'Dealership name is required' }, { status: 400 });
    }
    if (!priceId) priceId = secrets.get(plan === 'dealer' ? 'STRIPE_PRICE_DEALER' : 'STRIPE_PRICE_INDIVIDUAL');
    if (!priceId) return Response.json({ error: 'Pricing is not configured' }, { status: 500 });

    // Prevent duplicate active subscriptions and repeated free-trial cycling.
    // A prior subscription by this user or this dealership makes the next
    // checkout a normal paid resubscription with no fresh trial.
    const [userSubs, dealershipSubs] = await Promise.all([
      base44.asServiceRole.entities.Subscription.filter({ user_id: user.id }),
      user.dealership_id
        ? base44.asServiceRole.entities.Subscription.filter({ dealership_id: user.dealership_id })
        : Promise.resolve([]),
    ]);
    const priorSubsById = new Map();
    [...(userSubs || []), ...(dealershipSubs || [])].forEach((s) => priorSubsById.set(s.id, s));
    const priorSubs = [...priorSubsById.values()];
    const existingActive = priorSubs.find((s) => s.status === 'active' || s.status === 'trialing');
    if (existingActive) {
      return Response.json({ error: 'This account already has an active subscription.' }, { status: 409 });
    }
    const trialEligible = priorSubs.length === 0;

    const sk = secrets.get('STRIPE_SECRET_KEY') || Deno.env.get('STRIPE_SECRET_KEY');
    const appId = Deno.env.get('BASE44_APP_ID') || '';
    const origin = new URL(req.url).origin;

    const params = new URLSearchParams();
    params.append('mode', 'subscription');
    params.append('line_items[0][price]', priceId);
    params.append('line_items[0][quantity]', '1');
    if (user.email) params.append('customer_email', user.email);
    params.append('client_reference_id', user.id);
    params.append('success_url', `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`);
    params.append('cancel_url', `${origin}/checkout/cancel`);
    params.append('metadata[base44_app_id]', appId);
    params.append('metadata[user_id]', user.id);
    params.append('metadata[plan]', plan);
    params.append('metadata[name]', name);
    params.append('metadata[brand]', brand);
    params.append('metadata[city]', city);
    params.append('metadata[province]', province);
    params.append('metadata[managerName]', managerName);
    params.append('metadata[trial_eligible]', trialEligible ? 'true' : 'false');
    // One 14-day free trial per user/dealership history. Returning subscriptions
    // proceed without another free period.
    if (trialEligible) {
      const trialEnd = Math.floor(Date.now() / 1000) + 14 * 24 * 60 * 60;
      params.append('subscription_data[trial_end]', String(trialEnd));
    }
    params.append('subscription_data[metadata][base44_app_id]', appId);
    // Let users redeem any active Stripe promotion/coupon code on the checkout page.
    params.append('allow_promotion_codes', 'true');

    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${sk}`,
        'Stripe-Version': '2025-10-29.clover',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': crypto.randomUUID(),
      },
      body: params,
    });
    const data = await res.json();
    if (!res.ok) {
      console.error('createCheckoutSession stripe error', data?.error?.message);
      return Response.json({ error: data?.error?.message || 'Stripe error' }, { status: 400 });
    }
    return Response.json({ url: data.url });
  } catch (error) {
    console.error('createCheckoutSession error', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}