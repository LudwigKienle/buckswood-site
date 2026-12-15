// Restore Premium (and the coin wallet) on another device with a sign-in link.
// POST /api/login {email} – emails a link to the address Stripe has for the customer.
//   Always answers the same way, so nobody can test which addresses are customers.
// GET  /api/login?t=… – opens the link: sets the Premium cookie and goes to /premium.
import {configured, stripe, json, fail, SITE, verifyLink, sessionCookie, sessionToken, activeSubscription, isCompEmail} from './_lib.js';
import {readWallet, writeWallet} from './_wallet.js';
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
  const back = (q) => new Response(null, {status: 302, headers: {Location: SITE + '/premium?login=' + q, 'Cache-Control': 'no-store'}});
  if (!configured()) return back('unavailable');
  const data = verifyLink(new URL(request.url).searchParams.get('t'));
  if (!data || !data.c || !data.exp || Date.now() > data.exp) return back('expired');
  await creditMissed(data.c);
  // ok:false, at:0 → /api/me asks Stripe right away whether the subscription is active.
  // The same session also goes along in the address (#s=…) for browsers that drop cookies;
  // assets/catalog.js keeps it and removes it from the address bar.
  const session = {c: data.c, ok: false, at: 0};
  return new Response(null, {status: 302, headers: {
    Location: SITE + '/premium?login=ok#s=' + encodeURIComponent(sessionToken(session)), 'Cache-Control': 'no-store',
    'Set-Cookie': sessionCookie(session)
  }});
}

// Coin packs that were paid but never credited, because the buyer did not come back from
// Stripe (Instagram's browser, closed tab): credit them when the buyer signs in.
const MARKED_SINCE = 1797325200; // 2026-12-15 09:00 UTC, from then on every credited pack is marked
async function creditMissed(customer) {
  try {
    const list = await stripe('GET', '/checkout/sessions', {customer, status: 'complete', limit: 20});
    const w = await readWallet(customer);
    let changed = false;
    for (const s of list.data) {
      if (s.mode !== 'payment' || s.payment_status !== 'paid' || w.credited.includes(s.id)) continue;
      // The wallet remembers only its last few packs, so the checkout itself must show that
      // it was never credited: /api/activate marks it (credited, meta_sent since 15.12.2026).
      if (s.created < MARKED_SINCE || s.metadata?.credited || s.metadata?.meta_sent) continue;
      const coins = parseInt(s.metadata?.coins || '0', 10) || 0;
      if (!coins) continue;
      w.coins += coins;
      w.credited.push(s.id);
      changed = true;
      await stripe('POST', '/checkout/sessions/' + s.id, {metadata: {credited: new Date().toISOString()}});
      console.log('credited missed coin pack on sign-in', {customer, checkout: s.id, coins});
    }
    if (changed) await writeWallet(customer, w);
  } catch (err) {
    console.error('credit missed packs failed', err);
  }
}
