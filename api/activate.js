// GET /api/activate?session_id=cs_… – called after Checkout.
// Premium (subscription): sets the Premium cookie and, once per subscription, emails a
//   welcome with a sign-in link for other devices.
// Coins (payment): credits the pack once. If the buyer's email already has Premium on
//   another customer (bought coins on a new device by mistake), emails that customer a
//   sign-in link and tells the owner, so the coins can be refunded.
import {configured, stripe, json, fail, sessionCookie, sessionToken, readSession} from './_lib.js';
import {publicWallet} from './_wallet.js';
import {absorbAnonymous} from './_profile.js';
import {creditPack, welcomeOnce, trackOnce} from './_fulfill.js';

export async function GET(request) {
  if (!configured()) return json({premium: false}, 503);
  const id = new URL(request.url).searchParams.get('session_id') || '';
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json({premium: false, error: 'Unknown checkout.'}, 400);
  try {
    const s = await stripe('GET', '/checkout/sessions/' + id);
    if (s.status !== 'complete' || !s.customer) return json({premium: false, error: 'The payment is not finished yet.'}, 402);
    const email = s.customer_details?.email || '';
    if (s.mode !== 'payment') {
      await welcomeOnce(s, email);
      const track = await trackOnce(s, email);
      await absorbAnonymous(readSession(request), s.customer);
      return json({premium: true, track}, 200, {'Set-Cookie': sessionCookie({c: s.customer, ok: true, at: Date.now()})});
    }
    if (s.payment_status !== 'paid') return json({premium: false, error: 'The payment is not finished yet.'}, 402);
    const {added: now, wallet: w, premiumElsewhere} = await creditPack(s);
    const track = now ? await trackOnce(s, email) : [];
    // Already credited by the webhook a moment ago: still tell the page what the pack brought,
    // so it greets the buyer and unlocks the episode they paid for.
    const added = now || (w.credited.includes(id) ? parseInt(s.metadata?.coins || '0', 10) || 0 : 0);
    // Keep a known Premium state for the same customer; otherwise /api/me checks Stripe next time.
    const prev = readSession(request);
    const cookie = prev && prev.c === s.customer ? prev : {c: s.customer, ok: false, at: 0};
    // The token is a fallback for browsers that drop the cookie (the page keeps it and
    // sends it as a bearer token), so the coins never vanish after paying.
    return json({added, premiumElsewhere, track, token: sessionToken(cookie), ...publicWallet(w)}, 200, {'Set-Cookie': sessionCookie(cookie)});
  } catch (err) {
    return fail(err);
  }
}
