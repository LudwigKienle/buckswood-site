// Meta Conversions API: sends purchases from the server, so they count even when an ad
// blocker or Safari stops the browser pixel. The browser sends the same event with the
// same event ID (assets/catalog.js → BW.purchased), and Meta keeps only one of the two.
// Environment:
//   META_CAPI_TOKEN        access token from Events Manager → dataset → Settings → Conversions API
//   META_TEST_EVENT_CODE   optional, e.g. TEST12345 while checking events in "Test events"
// Events are only sent when the viewer agreed to the pixel before checkout (metadata mc=1).
import crypto from 'node:crypto';
import {SITE} from './_lib.js';

export const PIXEL_ID = '1698729201802693';
const API = 'https://graph.facebook.com/v21.0/';

const sha = v => crypto.createHash('sha256').update(String(v).trim().toLowerCase()).digest('hex');

// Checkout metadata from the browser: consent, Meta cookies, IP and user agent of the buyer.
export function checkoutMeta(request, body) {
  const m = body && typeof body.meta === 'object' ? body.meta : {};
  if (m.mc !== 1) return {mc: '0'};
  const clean = v => (typeof v === 'string' && /^fb\.\d\.\d+\.[\w.-]{1,200}$/.test(v) ? v : undefined);
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return {
    mc: '1',
    fbp: clean(m.fbp),
    fbc: clean(m.fbc),
    ip: ip ? ip.slice(0, 64) : undefined,
    ua: (request.headers.get('user-agent') || '').slice(0, 450) || undefined
  };
}

// What a finished checkout was, for the pixel and the Conversions API.
export function purchaseEvents(s) {
  const value = Math.round(s.amount_total || 0) / 100;
  const currency = String(s.currency || 'eur').toUpperCase();
  if (s.mode === 'subscription') {
    const base = {value, currency, content_ids: ['premium-monthly'], content_name: 'Buckswood Premium'};
    return [
      {name: 'Purchase', id: s.id, ...base},
      {name: 'Subscribe', id: s.id + ':sub', predicted_ltv: Math.round(value * 6 * 100) / 100, ...base}
    ];
  }
  const coins = s.metadata?.coins || '';
  return [{name: 'Purchase', id: s.id, value, currency, content_ids: ['coins-' + coins], content_name: coins + ' Buckswood Coins'}];
}

export function metaConfigured() {
  return Boolean(process.env.META_CAPI_TOKEN);
}

export async function sendPurchase(s, events, email) {
  const md = s.metadata || {};
  if (!metaConfigured() || md.mc !== '1') return false;
  const user_data = {
    ...(email ? {em: [sha(email)]} : {}),
    ...(s.customer ? {external_id: [sha(s.customer)]} : {}),
    ...(s.customer_details?.address?.country ? {country: [sha(s.customer_details.address.country)]} : {}),
    ...(md.fbp ? {fbp: md.fbp} : {}),
    ...(md.fbc ? {fbc: md.fbc} : {}),
    ...(md.ip ? {client_ip_address: md.ip} : {}),
    ...(md.ua ? {client_user_agent: md.ua} : {})
  };
  const data = events.map(e => ({
    event_name: e.name,
    event_time: s.created || Math.floor(Date.now() / 1000),
    event_id: e.id,
    action_source: 'website',
    event_source_url: SITE + (s.mode === 'subscription' ? '/premium' : '/watch'),
    user_data,
    custom_data: {
      value: e.value, currency: e.currency, content_ids: e.content_ids, content_name: e.content_name,
      content_type: 'product', num_items: 1, order_id: s.id,
      ...(e.predicted_ltv ? {predicted_ltv: e.predicted_ltv} : {})
    }
  }));
  try {
    const res = await fetch(API + PIXEL_ID + '/events?access_token=' + encodeURIComponent(process.env.META_CAPI_TOKEN), {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({data, ...(process.env.META_TEST_EVENT_CODE ? {test_event_code: process.env.META_TEST_EVENT_CODE} : {})})
    });
    if (!res.ok) { console.error('meta capi failed', res.status, (await res.text()).slice(0, 300)); return false; }
    return true;
  } catch (err) {
    console.error('meta capi failed', err);
    return false;
  }
}
