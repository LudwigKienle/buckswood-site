// Meta Conversions API: sends purchases from the server, so they count even when an ad
// blocker or Safari stops the browser pixel. The browser sends the same event with the
// same event ID (assets/catalog.js → BW.purchased), and Meta keeps only one of the two.
// Environment:
//   META_CAPI_TOKEN        access token from Events Manager → dataset → Settings → Conversions API
//   META_TEST_EVENT_CODE   optional, e.g. TEST12345 while checking events in "Test events"
// Events are only sent with consent (metadata mc=1) or for buyers outside the EEA, UK and Switzerland.
import crypto from 'node:crypto';
import {SITE} from './_lib.js';

export const PIXEL_ID = '1698729201802693';
const API = 'https://graph.facebook.com/v21.0/';

const sha = v => crypto.createHash('sha256').update(String(v).trim().toLowerCase()).digest('hex');

// Consent: in the EEA, the UK and Switzerland only with the viewer's consent in Google's
// consent message (the browser says mc=1). Everywhere else the pixel runs without asking.
const CONSENT_REGION = new Set(('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE ' +
  'IS LI NO GB CH').split(' '));
export function country(request) {
  return (request.headers.get('x-vercel-ip-country') || '').toUpperCase();
}
// Country a checkout was started from, for sales per market (api/elat-stats.js): Stripe only knows
// the billing country once somebody pays. Undefined when Vercel does not know it.
export function startCountry(request) {
  const c = country(request);
  return /^[A-Z]{2}$/.test(c) ? c : undefined;
}
// Unknown country counts as consent region, to be safe.
export function needsConsent(request) {
  const c = country(request);
  return !c || CONSENT_REGION.has(c);
}
const outsideConsentRegion = c => Boolean(c) && !CONSENT_REGION.has(String(c).toUpperCase());
export function allowed(request, mc) {
  return mc === 1 || mc === '1' || !needsConsent(request);
}

const cleanFb = v => (typeof v === 'string' && /^fb\.\d\.\d+\.[\w.-]{1,200}$/.test(v) ? v : undefined);
function cookie(request, name) {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : '';
}
function clientIp(request) {
  return (request.headers.get('x-forwarded-for') || '').split(',')[0].trim().slice(0, 64) || undefined;
}
function browserData(request, m = {}) {
  return {
    fbp: cleanFb(m.fbp) || cleanFb(cookie(request, '_fbp')),
    fbc: cleanFb(m.fbc) || cleanFb(cookie(request, '_fbc')),
    ip: clientIp(request),
    ua: (request.headers.get('user-agent') || '').slice(0, 450) || undefined
  };
}

// Checkout metadata: consent, Meta cookies, IP and user agent of the buyer, for the purchase later.
export function checkoutMeta(request, body) {
  const m = body && typeof body.meta === 'object' ? body.meta : {};
  if (!allowed(request, m.mc)) return {mc: '0'};
  return {mc: '1', ...browserData(request, m)};
}

// Browser events (PageView, ViewContent, …) mirrored from the pixel with the same event ID
// (POST /api/track), so Meta also gets them when the pixel is blocked.
export async function sendBrowserEvent(request, e) {
  const b = browserData(request, e);
  return post([{
    event_name: e.name,
    event_time: Math.floor(Date.now() / 1000),
    event_id: e.id,
    action_source: 'website',
    event_source_url: e.url,
    user_data: {
      ...(b.fbp ? {fbp: b.fbp} : {}),
      ...(b.fbc ? {fbc: b.fbc} : {}),
      ...(b.ip ? {client_ip_address: b.ip} : {}),
      ...(b.ua ? {client_user_agent: b.ua} : {}),
      ...(country(request) ? {country: [sha(country(request))]} : {})
    },
    custom_data: e.params || {}
  }]);
}

// List price of the yearly plan (keep in step with PLANS in assets/catalog.js).
export const YEAR_LIST = 39.99;

// What a finished checkout was, for the pixel and the Conversions API.
export function purchaseEvents(s) {
  const value = Math.round(s.amount_total || 0) / 100;
  const currency = String(s.currency || 'eur').toUpperCase();
  // Subscribe: predicted_ltv = 6 months (monthly) or 1.5 years (yearly); a 0 € start
  // (promo code) still counts at the list price.
  if (s.mode === 'subscription') {
    const yearly = s.metadata?.plan === 'year';
    const list = yearly ? YEAR_LIST : 4.99;
    const base = {value, currency, content_ids: [yearly ? 'premium-yearly' : 'premium-monthly'], content_name: yearly ? 'Buckswood Premium (yearly)' : 'Buckswood Premium'};
    return [
      {name: 'Purchase', id: s.id, ...base},
      {name: 'Subscribe', id: s.id + ':sub', predicted_ltv: Math.round((value > 0 ? value : list) * (yearly ? 1.5 : 6) * 100) / 100, ...base}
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
  // Without mc=1 still allowed when Stripe's billing country is outside the consent region.
  if (!metaConfigured() || (md.mc !== '1' && !outsideConsentRegion(s.customer_details?.address?.country))) return false;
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
  return post(data);
}

async function post(data) {
  if (!metaConfigured()) return false;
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
