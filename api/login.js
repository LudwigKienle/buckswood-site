// Restore Premium (and the coin wallet) on another device with a sign-in link.
// POST /api/login {email} – emails a link to the address Stripe has for the customer.
//   Always answers the same way, so nobody can test which addresses are customers.
// GET  /api/login?t=… – opens the link: sets the Premium cookie and goes to /premium.
import {configured, readSession, stripe, json, fail, SITE, verifyLink, sessionCookie, sessionToken, activeSubscription, isCompEmail} from './_lib.js';
import {mergeProfile, absorbAnonymous} from './_profile.js';
import {mailConfigured} from './_mail.js';
import {sendLoginLink} from './_signin.js';

const LINK_MINUTES = 30;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

// Best customer for an address: one with an active subscription, else the newest one.
// Stripe matches the email exactly, and buyers type it as they like (U2S8…@gmail.com), so
// look up the address as typed and in lower case.
async function findCustomer(typed) {
  const email = typed.toLowerCase();
  const data = [];
  for (const e of new Set([typed, email])) {
    const list = await stripe('GET', '/customers', {email: e, limit: 10});
    for (const c of list.data) if (!data.some(d => d.id === c.id)) data.push(c);
  }
  data.sort((a, b) => b.created - a.created);
  const list = {data};
  if (!list.data.length) {
    // Test access: give a listed address a customer so it has a coin wallet too.
    return isCompEmail(email) ? stripe('POST', '/customers', {email, description: 'Premium test access'}) : null;
  }
  for (const c of list.data) if (await activeSubscription(c.id)) return c;
  return list.data[0];
}

export async function POST(request) {
  if (!configured() || !mailConfigured()) return json({error: 'Sign-in by email is not available yet. Please write to us.'}, 503);
  let email = '';
  try { email = String((await request.json()).email || '').trim(); } catch {}
  if (!EMAIL.test(email)) return json({error: 'Please enter a valid email address.'}, 400);
  const done = json({ok: true, message: 'If this email has a Buckswood membership, a sign-in link is on its way. Check your inbox.'});
  try {
    const c = await findCustomer(email);
    if (!c) return done;
    await sendLoginLink({customer: c.id, email: c.email || email, minutes: LINK_MINUTES});
    return done;
  } catch (err) {
    return fail(err);
  }
}

export async function GET(request) {
  const back = (q) => new Response(null, {status: 302, headers: {Location: SITE + '/account?login=' + q, 'Cache-Control': 'no-store'}});
  if (!configured()) return back('unavailable');
  const data = verifyLink(new URL(request.url).searchParams.get('t'));
  if (!data || !data.c || !data.exp || Date.now() > data.exp) return back('expired');
  // The link proves the email: everything bought with it becomes one profile.
  let c = data.c;
  try { c = await mergeProfile(data.c); } catch (err) { console.error('profile merge failed', err); }
  await absorbAnonymous(readSession(request), c);
  // ok:false, at:0 → /api/me asks Stripe right away whether the subscription is active.
  // The same session also goes along in the address (#s=…) for browsers that drop cookies;
  // assets/catalog.js keeps it and removes it from the address bar.
  const session = {c, ok: false, at: 0};
  return new Response(null, {status: 302, headers: {
    Location: SITE + '/account?login=ok#s=' + encodeURIComponent(sessionToken(session)), 'Cache-Control': 'no-store',
    'Set-Cookie': sessionCookie(session)
  }});
}
