// Restore Premium (and the coin wallet) on another device with a sign-in link.
// POST /api/login {email} – emails a link to the address Stripe has for the customer.
//   Always answers the same way, so nobody can test which addresses are customers.
// GET  /api/login?t=… – opens the link: sets the Premium cookie and goes to /premium.
import {configured, stripe, json, fail, SITE, signLink, verifyLink, sessionCookie, activeSubscription, isCompEmail} from './_lib.js';
import {mailConfigured, sendMail, escapeHtml} from './_mail.js';

const LINK_MINUTES = 30;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

// Best customer for an address: one with an active subscription, else the newest one.
async function findCustomer(email) {
  const list = await stripe('GET', '/customers', {email, limit: 10});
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
  try { email = String((await request.json()).email || '').trim().toLowerCase(); } catch {}
  if (!EMAIL.test(email)) return json({error: 'Please enter a valid email address.'}, 400);
  const done = json({ok: true, message: 'If this email has a Buckswood membership, a sign-in link is on its way. Check your inbox.'});
  try {
    const c = await findCustomer(email);
    if (!c) return done;
    const token = signLink({c: c.id, exp: Date.now() + LINK_MINUTES * 60000});
    const url = SITE + '/api/login?t=' + encodeURIComponent(token);
    await sendMail({
      to: c.email || email,
      subject: 'Your Buckswood sign-in link',
      text: `Open this link to use your Buckswood membership in this browser:\n\n${url}\n\nThe link works for ${LINK_MINUTES} minutes. If you did not ask for it, you can ignore this email.`,
      html: `<p>Open this link to use your Buckswood membership in this browser:</p><p><a href="${escapeHtml(url)}">Sign in to Buckswood</a></p><p>The link works for ${LINK_MINUTES} minutes. If you did not ask for it, you can ignore this email.</p>`
    });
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
  // ok:false, at:0 → /api/me asks Stripe right away whether the subscription is active.
  return new Response(null, {status: 302, headers: {
    Location: SITE + '/premium?login=ok', 'Cache-Control': 'no-store',
    'Set-Cookie': sessionCookie({c: data.c, ok: false, at: 0})
  }});
}
