import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { secrets } from 'base44:runtime';
import { provisionWorkspace } from '../../shared/provisionWorkspace.ts';

/**
 * Stripe webhook. Verifies the signature, then on checkout.session.completed
 * provisions the dealership (dealer) or solo workspace (individual) and records
 * the Subscription. Also keeps subscription status in sync on update/delete.
 */
async function verifySignature(rawBody, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  const parts = {};
  sigHeader.split(',').forEach((p) => {
    const idx = p.indexOf('=');
    if (idx > -1) parts[p.slice(0, idx)] = p.slice(idx + 1);
  });
  if (!parts.t || !parts.v1) return false;
  const signedPayload = `${parts.t}.${rawBody}`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(signedPayload));
  const expected = [...new Uint8Array(sigBuf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (expected.length !== parts.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  return diff === 0;
}

async function stripeGet(path) {
  const sk = secrets.get('STRIPE_SECRET_KEY') || Deno.env.get('STRIPE_SECRET_KEY');
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    headers: { Authorization: `Bearer ${sk}`, 'Stripe-Version': '2025-10-29.clover' },
  });
  return res.json();
}

function mapStatus(s) {
  if (s === 'active') return 'active';
  if (s === 'past_due') return 'past_due';
  if (s === 'canceled' || s === 'cancelled') return 'canceled';
  if (s === 'trialing') return 'trialing';
  if (s === 'incomplete' || s === 'incomplete_expired') return 'incomplete';
  return 'active';
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const rawBody = await req.text();
    const sigHeader = req.headers.get('stripe-signature') || '';
    const webhookSecret = secrets.get('STRIPE_WEBHOOK_SECRET');
    const ok = await verifySignature(rawBody, sigHeader, webhookSecret);
    if (!ok) return Response.json({ error: 'Invalid signature' }, { status: 401 });

    const event = JSON.parse(rawBody);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const meta = session.metadata || {};
      const userId = meta.user_id;
      const plan = meta.plan === 'individual' ? 'individual' : 'dealer';
      if (!userId) return Response.json({ received: true, skipped: 'no_user' });

      // Idempotency
      const existing = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: session.subscription });
      if (existing && existing.length) return Response.json({ received: true, skipped: 'already' });

      let user = null;
      try { user = await base44.asServiceRole.entities.User.get(userId); } catch (_) { user = null; }
      if (!user) return Response.json({ received: true, skipped: 'no_user' });

      let dealershipId = user.dealership_id;
      if (!dealershipId) {
        const wsName = plan === 'individual'
          ? (meta.name || `${user.full_name || 'My'} Workspace`)
          : meta.name;
        const { dealership } = await provisionWorkspace(base44, {
          user,
          name: wsName,
          brand: meta.brand,
          city: meta.city,
          province: meta.province,
          managerName: meta.managerName,
          plan,
        });
        dealershipId = dealership.id;
      }

      let priceId = '';
      let periodEnd = '';
      let localStatus = 'active';
      try {
        const sub = await stripeGet(`/subscriptions/${session.subscription}`);
        priceId = sub?.items?.data?.[0]?.price?.id || '';
        periodEnd = sub?.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : '';
        localStatus = mapStatus(sub?.status);
      } catch (_) {}

      await base44.asServiceRole.entities.Subscription.create({
        dealership_id: dealershipId,
        user_id: userId,
        plan,
        status: localStatus,
        stripe_customer_id: session.customer || '',
        stripe_subscription_id: session.subscription || '',
        price_id: priceId,
        current_period_end: periodEnd,
      });
      return Response.json({ received: true, provisioned: true });
    }

    if (event.type === 'customer.subscription.updated') {
      const sub = event.data.object;
      const found = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: sub.id });
      if (found && found.length) {
        const rec = found[0];
        const periodEnd = sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : rec.current_period_end;
        await base44.asServiceRole.entities.Subscription.update(rec.id, { status: mapStatus(sub.status), current_period_end: periodEnd });
      }
      return Response.json({ received: true });
    }

    if (event.type === 'invoice.paid') {
      const inv = event.data.object;
      const subId = inv.subscription || inv.parent?.subscription_details?.subscription;
      if (subId) {
        const found = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: subId });
        if (found && found.length) {
          await base44.asServiceRole.entities.Subscription.update(found[0].id, { status: 'active' });
        }
      }
      return Response.json({ received: true });
    }

    if (event.type === 'invoice.payment_failed') {
      const inv = event.data.object;
      const subId = inv.subscription;
      if (subId) {
        const found = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: subId });
        if (found && found.length) {
          await base44.asServiceRole.entities.Subscription.update(found[0].id, { status: 'past_due' });
        }
      }
      return Response.json({ received: true });
    }

    if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object;
      const found = await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: sub.id });
      if (found && found.length) {
        await base44.asServiceRole.entities.Subscription.update(found[0].id, { status: 'canceled' });
      }
      return Response.json({ received: true });
    }

    return Response.json({ received: true, unhandled: event.type });
  } catch (error) {
    console.error('stripeWebhook error', error?.message);
    return Response.json({ error: error?.message || 'Webhook error' }, { status: 500 });
  }
}