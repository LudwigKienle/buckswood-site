// Sign-in for the phone apps (app/): a short code by email instead of a link, because a
// link would open in the browser, not in the app. Stateless, like everything here.
// POST /api/app-login {email}            → {challenge}  and emails a 6-character code
// POST /api/app-login {challenge, code}  → {token, premium} on success
// Step 1 answers the same way for every address, so nobody can test who is a customer:
// unknown addresses get a challenge whose code is never sent.
// The token is the same signed session as the bw_premium cookie; the app sends it as
// "Authorization: Bearer <token>" to /api/me and /api/play.
//
// App review: Apple and Google need a demo account but cannot read our emails. Set
//   APP_REVIEW_EMAIL  e.g. review@buckswood.art (also add it to PREMIUM_EMAILS for Premium)
//   APP_REVIEW_CODE   6 characters from the alphabet below, given to the reviewers
// and that one address signs in with that fixed code, without an email.
import crypto from 'node:crypto';
import {configured, readSession, stripe, json, fail, sessionToken, activeSubscription, isCompEmail} from './_lib.js';
import {mergeProfile, absorbAnonymous} from './_profile.js';
import {readWallet} from './_wallet.js';
import {isAppPurchase} from './_appcoins.js';
import {mailConfigured} from './_mail.js';
import {sendLoginCode} from './_signin.js';
import {verifyPlay} from './_play.js';

const CODE_MINUTES = 15;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I: easy to type
const key = () => process.env.SESSION_SECRET + ':app-code';
const mac = s => crypto.createHmac('sha256', key()).update(s).digest('base64url');

function newCode() {
  let out = '';
  for (const b of crypto.randomBytes(6)) out += ALPHABET[b % 32];
  return out;
}
function seal(data) {
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  return body + '.' + mac(body);
}
function open(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const want = mac(body);
  if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
}

function reviewCode(email) {
  const want = (process.env.APP_REVIEW_EMAIL || '').trim().toLowerCase();
  const code = (process.env.APP_REVIEW_CODE || '').trim().toUpperCase();
  return want && email === want && /^[A-Z0-9]{6}$/.test(code) ? code : '';
}

// purchaseToken: someone who bought Premium in the Android app and has no website profile yet
// gets one, so the subscription can be linked to it after the code (api/google.js).
// The same goes for someone who bought coins in the app without an account.
async function findCustomer(email, purchaseToken, session) {
  const list = await stripe('GET', '/customers', {email, limit: 10});
  if (!list.data.length && isCompEmail(email)) return stripe('POST', '/customers', {email, description: 'Premium test access'});
  if (!list.data.length && purchaseToken) {
    const v = await verifyPlay(purchaseToken);
    if (v.active) return stripe('POST', '/customers', {email, description: 'Google Play subscriber'});
  }
  if (!list.data.length && session && session.c) {
    const w = await readWallet(session.c);
    if (!w.email && w.credited.some(isAppPurchase)) return stripe('POST', '/customers', {email, description: 'Coins from the app'});
  }
  if (!list.data.length) return null;
  for (const c of list.data) if (await activeSubscription(c.id)) return c;
  return list.data[0];
}

export async function POST(request) {
  if (!configured() || !mailConfigured()) return json({error: 'Sign-in is not available right now. Please try again later.'}, 503);
  const body = await request.json().catch(() => ({}));
  try {
    if (body.challenge) return await verify(body, request);
    const email = String(body.email || '').trim().toLowerCase();
    if (!EMAIL.test(email)) return json({error: 'Please enter a valid email address.'}, 400);
    const review = reviewCode(email);
    const code = review || newCode();
    const nonce = crypto.randomBytes(9).toString('base64url');
    const c = await findCustomer(email, typeof body.purchaseToken === 'string' ? body.purchaseToken : '', readSession(request));
    if (c && !review) await sendLoginCode({email: c.email || email, code, minutes: CODE_MINUTES});
    const challenge = seal({c: c ? c.id : null, h: mac(nonce + ':' + code), n: nonce, exp: Date.now() + CODE_MINUTES * 60000});
    return json({ok: true, challenge, message: 'If this email has a Buckswood membership, a code is on its way. Check your inbox.'});
  } catch (err) {
    return fail(err);
  }
}

async function verify({challenge, code}, request) {
  const data = open(challenge);
  const typed = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const wrong = json({error: 'This code is wrong or has expired. Ask for a new one.'}, 401);
  if (!data || !data.c || !data.exp || Date.now() > data.exp || typed.length !== 6) return wrong;
  const want = mac(data.n + ':' + typed);
  if (want.length !== data.h.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(data.h))) return wrong;
  // The code proves the email, like the link on the website: everything bought with it
  // becomes one profile, so the app and the website show the same coins.
  let c = data.c;
  try { c = await mergeProfile(data.c); } catch (err) { console.error('profile merge failed', err); }
  await absorbAnonymous(readSession(request), c);
  // ok:false, at:0 → the app's next /api/me call asks Stripe and returns a fresh token.
  return json({ok: true, token: sessionToken({c, ok: false, at: 0})});
}
