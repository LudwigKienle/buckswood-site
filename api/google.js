// POST /api/google {purchaseToken, productId} – Premium bought in the Android app through
// Google Play Billing. We ask Google Play (Android Publisher API, purchases.subscriptionsv2)
// whether the token belongs to an active Premium subscription of our app, and answer with
// the same kind of signed session token as /api/apple: it remembers when the subscription
// ends (ax), and the app sends its purchase again on every start, so renewals and
// cancellations follow.
//
// Needs env GOOGLE_PLAY_SERVICE_ACCOUNT: the JSON key of a Google Cloud service account
// that has access to the app in Play Console (Users and permissions → "View financial data").
import crypto from 'node:crypto';
import {json, sessionToken} from './_lib.js';

export const PACKAGE = 'art.buckswood.app';
export const PREMIUM_PRODUCTS = ['art.buckswood.premium.monthly'];
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const ACTIVE = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD'];

let cached = null; // {token, exp}

function account() {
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

export async function POST(request) {
  const sa = account();
  if (!process.env.SESSION_SECRET || !sa) return json({error: 'Not available right now.'}, 503);
  const {purchaseToken, productId} = await request.json().catch(() => ({}));
  if (!purchaseToken || typeof purchaseToken !== 'string' || purchaseToken.length > 4096) return json({error: 'This purchase could not be verified.'}, 400);
  if (productId && !PREMIUM_PRODUCTS.includes(productId)) return json({error: 'Unknown product.'}, 400);
  let sub;
  try {
    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`;
    const res = await fetch(url, {headers: {Authorization: 'Bearer ' + await accessToken(sa)}});
    sub = await res.json();
    if (!res.ok) {
      console.error('google play', res.status, sub && sub.error && sub.error.message);
      return json({error: 'This purchase could not be verified.'}, res.status >= 500 ? 502 : 400);
    }
  } catch (err) {
    console.error('google play', err.message);
    return json({error: 'Google Play is not reachable right now.'}, 502);
  }
  const items = (sub.lineItems || []).filter(i => PREMIUM_PRODUCTS.includes(i.productId));
  if (!items.length) return json({error: 'Unknown product.'}, 400);
  const expires = Math.max(...items.map(i => Date.parse(i.expiryTime) || 0));
  const active = ACTIVE.includes(sub.subscriptionState) && expires > Date.now();
  const token = sessionToken({c: null, ax: expires, ot: 'gp:' + String(sub.latestOrderId || '').slice(0, 64), ok: active, at: Date.now()});
  return json({ok: true, premium: active, expires: expires ? new Date(expires).toISOString() : null, token});
}
