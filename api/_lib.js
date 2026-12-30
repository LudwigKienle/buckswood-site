// Shared helpers for the Premium functions. Files starting with "_" are not routes.
// Environment (Vercel → Project → Settings → Environment Variables):
//   STRIPE_SECRET_KEY   sk_test_… while testing, sk_live_… for real payments
//   STRIPE_PRICE_ID     price_… of the "Buckswood Premium" monthly price (test mode)
//   STRIPE_LIVE_PRICE_ID optional; with an sk_live_ key the live price below is used by default
//   STRIPE_YEAR_PRICE_ID      price_… of the yearly Premium price (test mode)
//   STRIPE_LIVE_YEAR_PRICE_ID optional; overrides LIVE_YEAR_PRICE below
//   SESSION_SECRET      long random string that signs the Premium cookie
//   STRIPE_AUTOMATIC_TAX=1   optional, only once Stripe Tax is set up
//   STRIPE_TOS_CONSENT=1     optional, required terms checkbox (needs terms URL in Stripe)
//   RESEND_API_KEY      sends the cancellation confirmation (see _mail.js)
//   BLOB_READ_WRITE_TOKEN  set by Vercel when the Blob store is connected (paid episodes, see _wallet.js)
//   APP_PLAY_KEY        shared with the iOS app so it can stream episodes it sold through Apple
// The phone apps (app/) send the same signed session as a header instead of a cookie:
//   Authorization: Bearer <token>   (token from POST /api/app-login)
import crypto from 'node:crypto';
import {verifyPlay, tokenFromMetadata} from './_play.js';
import {OWNER} from './_mail.js';

export const SITE = process.env.SITE_URL || 'https://www.buckswood.art';
const COOKIE = 'bw_premium';
const RECHECK_MS = 6 * 3600 * 1000; // ask Stripe again after six hours

// Live "Buckswood Premium" €4.99/month price on the buckswood.art Stripe account.
// Price IDs are not secret. A live key cannot use the test price, so pick by key mode.
const LIVE_PRICE = 'price_1UmDzqKnCkQOoj6cFobB8aWe';
export function stripeMode() {
  return /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY || '') ? 'live' : 'test';
}
export function priceId() {
  return stripeMode() === 'live' ? (process.env.STRIPE_LIVE_PRICE_ID || LIVE_PRICE) : process.env.STRIPE_PRICE_ID;
}
// Yearly Premium (one year up front, shown on the pages as a monthly price). Without a
// price (test mode with no STRIPE_YEAR_PRICE_ID) the pages show only the monthly plan
// and /api/checkout refuses "year".
const LIVE_YEAR_PRICE = 'price_1UndBUKnCkQOoj6czLzM7KOr'; // €39.99/year, created 17.12.2026
export function yearPriceId() {
  return stripeMode() === 'live' ? (process.env.STRIPE_LIVE_YEAR_PRICE_ID || LIVE_YEAR_PRICE) : (process.env.STRIPE_YEAR_PRICE_ID || '');
}
export function yearlyOn() {
  return Boolean(yearPriceId());
}

export function configured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && priceId() && process.env.SESSION_SECRET);
}

// Stripe expects form encoding with bracketed keys: line_items[0][price]=…
function encode(obj, prefix, out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') encode(v, key, out);
    else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v)));
  }
  return out;
}

// idempotencyKey: repeating the same request with it returns the first result again.
export async function stripe(method, path, params, idempotencyKey) {
  const query = params ? encode(params).join('&') : '';
  const res = await fetch('https://api.stripe.com/v1' + path + (method === 'GET' && query ? '?' + query : ''), {
    method,
    headers: {
      Authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY,
      ...(idempotencyKey ? {'Idempotency-Key': idempotencyKey} : {}),
      ...(method === 'GET' ? {} : {'Content-Type': 'application/x-www-form-urlencoded'})
    },
    body: method === 'GET' ? undefined : query
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error?.message || 'Stripe request failed'), {status: res.status});
  return data;
}

// Premium without paying, for testing: the owner plus PREMIUM_EMAILS (comma list).
export function isCompEmail(email) {
  const list = [OWNER, ...(process.env.PREMIUM_EMAILS || '').split(',')].map(e => e.trim().toLowerCase()).filter(Boolean);
  return Boolean(email) && list.includes(String(email).trim().toLowerCase());
}

export async function activeSubscription(customer) {
  const list = await stripe('GET', '/subscriptions', {customer, status: 'all', limit: 10});
  const sub = list.data.find(s => ['active', 'trialing', 'past_due'].includes(s.status));
  if (sub) return sub;
  const c = await stripe('GET', '/customers/' + customer);
  if (isCompEmail(c.email)) return {status: 'active', comp: true};
  return playSubscription(c);
}

// Premium bought in the Android app and linked to this profile (api/google.js). The stored
// end date is trusted until it passes; then Google is asked again (renewal or not).
async function playSubscription(c) {
  const md = c.metadata || {};
  if (!md.gp_order) return null;
  if (Number(md.gp_exp) > Date.now()) return {status: 'active', play: true};
  const token = tokenFromMetadata(md);
  if (!token) return null;
  const v = await verifyPlay(token);
  if (v.error) { console.error('play recheck', c.id, v.error); return null; }
  try { await stripe('POST', '/customers/' + c.id, {metadata: {gp_exp: String(v.expires)}}); } catch (err) { console.error(err); }
  return v.active ? {status: 'active', play: true} : null;
}

// Signed cookie: base64url(JSON).hmac — holds the Stripe customer and the last check.
function sign(data) {
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  const mac = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(body).digest('base64url');
  return body + '.' + mac;
}
function verify(token) {
  const [body, mac] = (token || '').split('.');
  if (!body || !mac) return null;
  const expected = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(body).digest('base64url');
  if (mac.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
}

// Sign-in links by email: a separate key, so a link token can never pass as a cookie.
function linkKey() { return process.env.SESSION_SECRET + ':login-link'; }
export function signLink(data) { return signWith(linkKey(), data); }
export function verifyLink(token) { return verifyWith(linkKey(), token); }
// Tickets for rewarded ads (api/ad-reward.js), with a key of their own for the same reason.
function ticketKey() { return process.env.SESSION_SECRET + ':ad-ticket'; }
export function signTicket(data) { return signWith(ticketKey(), data); }
export function verifyTicket(token) { return verifyWith(ticketKey(), token); }
// Confirmation links for deleting an account (api/delete-account.js), again with their own key.
function deleteKey() { return process.env.SESSION_SECRET + ':delete-account'; }
export function signDelete(data) { return signWith(deleteKey(), data); }
export function verifyDelete(token) { return verifyWith(deleteKey(), token); }
function signWith(key, data) {
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  return body + '.' + crypto.createHmac('sha256', key).update(body).digest('base64url');
}
function verifyWith(key, token) {
  const [body, mac] = String(token || '').split('.');
  if (!body || !mac) return null;
  const expected = crypto.createHmac('sha256', key).update(body).digest('base64url');
  if (mac.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
}

// A cookie names a Stripe customer of one mode (test or live). Customers do not exist
// across modes, so a cookie from the other mode (or from before modes were recorded,
// which were all test) is ignored.
export function hasSessionCookie(request) {
  return /(?:^|;\s*)bw_premium=/.test(request.headers.get('cookie') || '');
}
export function readSession(request) {
  const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)bw_premium=([^;]+)/);
  // Cookie first; the bearer token is the fallback (apps, and browsers that drop the cookie).
  const s = (m && verify(decodeURIComponent(m[1]))) || bearerSession(request);
  if (s && s.ax !== undefined) {
    // Bought through Apple in the iOS app: valid until the subscription ends (one day of
    // grace, because the app refreshes the token with Apple's latest transaction on start).
    s.ok = Boolean(s.ok) && Date.now() < s.ax + 86400000;
    return s;
  }
  return s && (s.m || 'test') === stripeMode() ? s : null;
}
// The apps keep the session themselves and send it as a bearer token.
export function fromBearer(request) {
  return /^Bearer\s+\S/.test(request.headers.get('authorization') || '');
}
function bearerSession(request) {
  const m = (request.headers.get('authorization') || '').match(/^Bearer\s+(\S+)$/);
  return m ? verify(m[1]) : null;
}
export function sessionToken(data) {
  return sign({...data, m: stripeMode()});
}
export function sessionCookie(data) {
  return `${COOKIE}=${sign({...data, m: stripeMode()})}; Path=/; Max-Age=${400 * 86400}; HttpOnly; Secure; SameSite=Lax`;
}
export function clearedCookie() {
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}
export function needsRecheck(session) {
  return !session.at || Date.now() - session.at > RECHECK_MS;
}

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers}
  });
}
export function fail(err) {
  console.error(err);
  return json({error: 'Something went wrong with the payment service. Please try again in a moment.'}, 502);
}
