// POST /api/stripe-webhook – Stripe calls this right after a payment, so coins and Premium
// are fulfilled even when the buyer never comes back to our site (Instagram's browser,
// closed tab). /api/activate does the same when the buyer does come back; every step runs
// once, whichever path gets there first (api/_fulfill.js).
//
// Events (Stripe Dashboard → Developers → Webhooks → endpoint https://www.buckswood.art/api/stripe-webhook):
//   checkout.session.completed, checkout.session.async_payment_succeeded  coins / Premium welcome / Meta purchase
//   invoice.paid                                                         Premium renewals → Meta Purchase
// Environment: STRIPE_WEBHOOK_SECRET (whsec_…, the endpoint's signing secret).
import crypto from 'node:crypto';
import {configured, stripe, json} from './_lib.js';
import {creditPack, welcomeOnce, trackOnce} from './_fulfill.js';
import {sendPurchase} from './_meta.js';

const TOLERANCE_S = 300;
// The buyer usually comes back from Stripe within a few seconds and /api/activate credits
// the pack then. Waiting a little keeps the two paths from running at the same moment.
const SETTLE_MS = 4000;

function verified(raw, header, secret) {
  const sigs = [];
  let t = '';
  for (const kv of String(header || '').split(',')) {
    const [k, v] = kv.split('=');
    if (k === 't') t = v;
    if (k === 'v1' && v) sigs.push(v);
  }
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > TOLERANCE_S) return false;
  const expected = crypto.createHmac('sha256', secret).update(t + '.' + raw).digest('hex');
  return sigs.some(s => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}

export async function POST(request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!configured() || !secret) return json({error: 'Webhook not configured.'}, 503);
  const raw = await request.text();
  if (!verified(raw, request.headers.get('stripe-signature'), secret)) return json({error: 'Bad signature.'}, 400);
  let event;
  try { event = JSON.parse(raw); } catch { return json({error: 'Bad body.'}, 400); }
  try {
    const obj = event.data?.object || {};
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      await checkoutDone(obj.id);
    } else if (event.type === 'invoice.paid') {
      await renewal(obj);
    }
    return json({received: true});
  } catch (err) {
    // A 500 makes Stripe retry later, which is what we want for a passing Stripe or mail hiccup.
    console.error('stripe webhook failed', event.type, event.id, err);
    return json({error: 'Failed.'}, 500);
  }
}

async function checkoutDone(id) {
  if (!/^cs_(test|live)_/.test(id || '')) return;
  let s = await stripe('GET', '/checkout/sessions/' + id);
  if (s.status !== 'complete' || !s.customer) return;
  const email = s.customer_details?.email || '';
  if (s.mode === 'subscription') {
    await welcomeOnce(s, email);
    await trackOnce(s, email);
    return;
  }
  if (s.payment_status !== 'paid' || !s.metadata?.coins) return;
  await new Promise(r => setTimeout(r, SETTLE_MS));
  s = await stripe('GET', '/checkout/sessions/' + id); // fresh: /api/activate may have credited it meanwhile
  const {added} = await creditPack(s);
  if (added) {
    await trackOnce(s, email);
    console.log('webhook credited coin pack', {checkout: id, customer: s.customer, coins: added});
  }
}

// Premium renewals (monthly or yearly): report each paid renewal to Meta as a Purchase, with the
// invoice as event ID (Stripe may send an event twice; Meta drops the repeat).
async function renewal(inv) {
  if (inv.billing_reason !== 'subscription_cycle' || !(inv.amount_paid > 0)) return;
  const subId = typeof inv.subscription === 'string' ? inv.subscription
    : inv.subscription?.id || inv.parent?.subscription_details?.subscription;
  // The first checkout of the subscription holds the buyer's consent and Meta cookies.
  const list = subId ? await stripe('GET', '/checkout/sessions', {subscription: subId, limit: 1}) : {data: []};
  const first = list.data[0];
  const value = Math.round(inv.amount_paid) / 100;
  const currency = String(inv.currency || 'eur').toUpperCase();
  const s = {
    id: inv.id, mode: 'subscription', created: inv.status_transitions?.paid_at || inv.created,
    customer: typeof inv.customer === 'string' ? inv.customer : inv.customer?.id,
    customer_details: {address: {country: inv.customer_address?.country || first?.customer_details?.address?.country}},
    metadata: first?.metadata || {}
  };
  await sendPurchase(s, [{name: 'Purchase', id: inv.id, value, currency, content_ids: [first?.metadata?.plan === 'year' ? 'premium-yearly' : 'premium-monthly'], content_name: 'Buckswood Premium renewal'}], inv.customer_email || '');
}
