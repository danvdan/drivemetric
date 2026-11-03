import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { secrets } from 'base44:runtime';

/**
 * Platform owner only. Manage Stripe subscriptions and plan pricing.
 * Actions: list_subscriptions (default), list_prices, update_price, cancel, refund.
 */
const STRIPE_VERSION = '2025-10-29.clover';
const DEALER_PRODUCT = 'prod_V7wM5D8aB4mNPz';
const INDIVIDUAL_PRODUCT = 'prod_V7wMLxnA53MF79';

function sk(headers) {
  return { Authorization: `Bearer ${secrets.get('STRIPE_SECRET_KEY') || Deno.env.get('STRIPE_SECRET_KEY')}`, 'Stripe-Version': STRIPE_VERSION, ...headers };
}

async function stripeCall(path, opts = {}) {
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    ...opts,
    headers: sk(opts.headers || {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Stripe error');
  return data;
}

async function ensureConfig(base44) {
  const existing = await base44.asServiceRole.entities.PlatformConfig.list('-created_date', 5);
  if (existing && existing.length) return existing[0];
  return await base44.asServiceRole.entities.PlatformConfig.create({
    dealer_price_id: secrets.get('STRIPE_PRICE_DEALER') || '',
    individual_price_id: secrets.get('STRIPE_PRICE_INDIVIDUAL') || '',
    dealer_product_id: DEALER_PRODUCT,
    individual_product_id: INDIVIDUAL_PRODUCT,
    dealer_amount: 199,
    individual_amount: 29,
  });
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const appId = Deno.env.get('BASE44_APP_ID') || '';
    const body = await req.json().catch(() => ({}));
    const action = body.action || 'list_subscriptions';

    // Public: any logged-in user can read the active plan prices (shown on the
    // pricing page). All other actions are platform-owner only.
    if (action === 'list_prices') {
      const cfg = await ensureConfig(base44);
      return Response.json({
        dealer: { priceId: cfg.dealer_price_id, productId: cfg.dealer_product_id, amount: cfg.dealer_amount },
        individual: { priceId: cfg.individual_price_id, productId: cfg.individual_product_id, amount: cfg.individual_amount },
      });
    }

    if (!user.is_platform_owner) return Response.json({ error: 'Forbidden' }, { status: 403 });

    if (action === 'status') {
      const cfg = await ensureConfig(base44);
      const stripeSecret = secrets.get('STRIPE_SECRET_KEY') || Deno.env.get('STRIPE_SECRET_KEY') || '';
      const webhookSecret = secrets.get('STRIPE_WEBHOOK_SECRET') || '';
      const stripeMode = stripeSecret.startsWith('sk_live_')
        ? 'live'
        : stripeSecret.startsWith('sk_test_')
          ? 'test'
          : 'unknown';

      return Response.json({
        stripe_mode: stripeMode,
        stripe_key_configured: !!stripeSecret,
        webhook_configured: !!webhookSecret,
        billing_enabled: cfg?.billing_enabled === true,
        dealer_amount: Number(cfg?.dealer_amount || 0),
        individual_amount: Number(cfg?.individual_amount || 0),
        pilot_dealership_ids: Array.isArray(cfg?.pilot_dealership_ids) ? cfg.pilot_dealership_ids : [],
        trial_days: 14,
      });
    }

    if (action === 'update_price') {
      const plan = body.plan === 'individual' ? 'individual' : 'dealer';
      const amount = Math.round(Number(body.amount));
      if (!amount || amount < 1) return Response.json({ error: 'Valid amount required' }, { status: 400 });
      const cfg = await ensureConfig(base44);
      const productId = plan === 'dealer' ? cfg.dealer_product_id : cfg.individual_product_id;
      const oldPriceId = plan === 'dealer' ? cfg.dealer_price_id : cfg.individual_price_id;

      const params = new URLSearchParams();
      params.append('unit_amount', String(amount * 100));
      params.append('currency', 'usd');
      params.append('recurring[interval]', 'month');
      params.append('product', productId);
      params.append('metadata[base44_app_id]', appId);
      const newPrice = await stripeCall('/prices', {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID(), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params,
      });

      if (oldPriceId && oldPriceId !== newPrice.id) {
        try {
          const arch = new URLSearchParams();
          arch.append('active', 'false');
          await stripeCall(`/prices/${oldPriceId}`, {
            method: 'POST',
            headers: { 'Idempotency-Key': crypto.randomUUID(), 'Content-Type': 'application/x-www-form-urlencoded' },
            body: arch,
          });
        } catch (e) {
          console.error('archive old price error', e?.message);
        }
      }

      const updates = plan === 'dealer'
        ? { dealer_price_id: newPrice.id, dealer_amount: amount }
        : { individual_price_id: newPrice.id, individual_amount: amount };
      await base44.asServiceRole.entities.PlatformConfig.update(cfg.id, updates);
      return Response.json({ success: true, plan, newPriceId: newPrice.id, amount });
    }

    if (action === 'list_subscriptions') {
      const [subs, users] = await Promise.all([
        base44.asServiceRole.entities.Subscription.list('-created_date', 500),
        base44.asServiceRole.entities.User.list('-created_date', 500),
      ]);
      const userEmail = {};
      for (const u of users) userEmail[u.id] = u.email;
      const rows = subs.map((s) => ({
        id: s.id,
        plan: s.plan,
        status: s.status,
        user: userEmail[s.user_id] || '',
        user_id: s.user_id,
        stripe_subscription_id: s.stripe_subscription_id,
        current_period_end: s.current_period_end || '',
      }));
      return Response.json({ subscriptions: rows });
    }

    if (action === 'cancel') {
      const subId = String(body.stripe_subscription_id || '').trim();
      if (!subId) return Response.json({ error: 'stripe_subscription_id required' }, { status: 400 });
      await stripeCall(`/subscriptions/${subId}`, { method: 'DELETE' });
      const local = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: subId });
      if (local && local.length) {
        await base44.asServiceRole.entities.Subscription.update(local[0].id, { status: 'canceled' });
      }
      return Response.json({ success: true, canceled: subId });
    }

    if (action === 'refund') {
      const subId = String(body.stripe_subscription_id || '').trim();
      if (!subId) return Response.json({ error: 'stripe_subscription_id required' }, { status: 400 });
      const invoices = await stripeCall(`/invoices?subscription=${subId}&limit=1`);
      const inv = invoices?.data?.[0];
      if (!inv || (!inv.charge && !inv.payment_intent)) {
        return Response.json({ error: 'No chargeable invoice found to refund' }, { status: 400 });
      }
      const rParams = new URLSearchParams();
      if (inv.payment_intent) rParams.append('payment_intent', inv.payment_intent);
      else rParams.append('charge', inv.charge);
      rParams.append('metadata[base44_app_id]', appId);
      const refund = await stripeCall('/refunds', {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID(), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: rParams,
      });
      return Response.json({ success: true, refundId: refund.id, amount: refund.amount });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('manageBilling error', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}