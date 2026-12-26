// Google Play subscriptions (Android app): ask the Android Publisher API about a purchase
// token. Used by /api/google (the app sends its purchase) and by activeSubscription in
// _lib.js (a website profile linked to a Play subscription). Imports nothing from _lib.js,
// so both can use it.
//
// Needs env GOOGLE_PLAY_SERVICE_ACCOUNT: the JSON key of a Google Cloud service account
// that has access to the app in Play Console (Users and permissions → "View financial data").
import crypto from 'node:crypto';

export const PACKAGE = 'art.buckswood.app';
export const PREMIUM_PRODUCTS = ['art.buckswood.premium.monthly'];
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const ACTIVE = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD'];

let cached = null; // {token, exp}

export function playAccount() {
  try { return JSON.parse(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT || ''); } catch { return null; }
}

async function accessToken(sa) {
  if (cached && cached.exp > Date.now() + 60000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const body = enc({alg: 'RS256', typ: 'JWT'}) + '.' + enc({iss: sa.client_email, scope: SCOPE, aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600});
  const sig = crypto.sign('RSA-SHA256', Buffer.from(body), sa.private_key).toString('base64url');
  const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {'Content-Type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: body + '.' + sig})
  });
  const d = await res.json();
  if (!res.ok || !d.access_token) throw new Error('google auth failed: ' + (d.error || res.status));
  cached = {token: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000};
  return cached.token;
}

// → {active, expires (ms), order} or {error, status}. The order id without its renewal
// suffix ("GPA.1234-…..0" → "GPA.1234-…") names the subscription across renewals.
export async function verifyPlay(purchaseToken) {
  const sa = playAccount();
  if (!sa) return {error: 'Not available right now.', status: 503};
  if (!purchaseToken || typeof purchaseToken !== 'string' || purchaseToken.length > 2000) return {error: 'This purchase could not be verified.', status: 400};
  let sub;
  try {
    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`;
    const res = await fetch(url, {headers: {Authorization: 'Bearer ' + await accessToken(sa)}});
    sub = await res.json();
    if (!res.ok) {
      console.error('google play', res.status, sub && sub.error && sub.error.message);
      return {error: 'This purchase could not be verified.', status: res.status >= 500 ? 502 : 400};
    }
  } catch (err) {
    console.error('google play', err.message);
    return {error: 'Google Play is not reachable right now.', status: 502};
  }
  const items = (sub.lineItems || []).filter(i => PREMIUM_PRODUCTS.includes(i.productId));
  if (!items.length) return {error: 'Unknown product.', status: 400};
  const expires = Math.max(...items.map(i => Date.parse(i.expiryTime) || 0));
  const active = ACTIVE.includes(sub.subscriptionState) && expires > Date.now();
  const order = String(sub.latestOrderId || '').replace(/\.\.\d+$/, '').slice(0, 64);
  return {active, expires, order};
}

// A coin pack (one-time product). → {product, order, quantity, test} or {error, status}
export async function verifyPlayProduct(purchaseToken) {
  const sa = playAccount();
  if (!sa) return {error: 'Not available right now.', status: 503};
  if (!purchaseToken || typeof purchaseToken !== 'string' || purchaseToken.length > 2000) return {error: 'This purchase could not be verified.', status: 400};
  let p;
  try {
    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/productsv2/tokens/${encodeURIComponent(purchaseToken)}`;
    const res = await fetch(url, {headers: {Authorization: 'Bearer ' + await accessToken(sa)}});
    p = await res.json();
    if (!res.ok) {
      console.error('google play product', res.status, p && p.error && p.error.message);
      return {error: 'This purchase could not be verified.', status: res.status >= 500 ? 502 : 400};
    }
  } catch (err) {
    console.error('google play product', err.message);
    return {error: 'Google Play is not reachable right now.', status: 502};
  }
  const state = p.purchaseStateContext && p.purchaseStateContext.purchaseState;
  if (state === 'PENDING') return {error: 'This payment is still pending.', status: 409};
  const item = (p.productLineItem || [])[0];
  if (!item) return {error: 'Unknown product.', status: 400};
  const offer = item.productOfferDetails || {};
  if (state !== 'PURCHASED' || offer.refundableQuantity === 0) return {error: 'This purchase was refunded.', status: 410};
  // Purchases without an order number (none expected) are named by their token.
  const order = /^[\w.-]{1,60}$/.test(p.orderId || '') ? p.orderId : crypto.createHash('sha256').update(purchaseToken).digest('hex').slice(0, 40);
  return {product: item.productId, order, quantity: offer.quantity || 1, test: Boolean(p.testPurchaseContext)};
}

// A purchase token can be longer than one Stripe metadata value (500 characters).
export function tokenMetadata(token) {
  const out = {};
  for (let i = 0; i < 4; i++) out['gp_t' + i] = token.slice(i * 500, (i + 1) * 500);
  return out;
}
export function tokenFromMetadata(md = {}) {
  return [0, 1, 2, 3].map(i => md['gp_t' + i] || '').join('');
}
