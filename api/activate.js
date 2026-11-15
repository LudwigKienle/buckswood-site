// GET /api/activate?session_id=cs_… – called after Checkout.
// Premium (subscription): sets the Premium cookie. Coins (payment): credits the pack once.
import {configured, stripe, json, fail, sessionCookie, readSession} from './_lib.js';
import {readWallet, writeWallet, publicWallet} from './_wallet.js';

export async function GET(request) {
  if (!configured()) return json({premium: false}, 503);
  const id = new URL(request.url).searchParams.get('session_id') || '';
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json({premium: false, error: 'Unknown checkout.'}, 400);
  try {
    const s = await stripe('GET', '/checkout/sessions/' + id);
    if (s.status !== 'complete' || !s.customer) return json({premium: false, error: 'The payment is not finished yet.'}, 402);
    if (s.mode !== 'payment') {
      return json({premium: true}, 200, {'Set-Cookie': sessionCookie({c: s.customer, ok: true, at: Date.now()})});
    }
    if (s.payment_status !== 'paid') return json({premium: false, error: 'The payment is not finished yet.'}, 402);
    const w = await readWallet(s.customer);
    const added = w.credited.includes(id) ? 0 : parseInt(s.metadata?.coins || '0', 10) || 0;
    if (added) {
      w.coins += added;
      w.credited.push(id);
      await writeWallet(s.customer, w);
    }
    // Keep a known Premium state for the same customer; otherwise /api/me checks Stripe next time.
    const prev = readSession(request);
    const cookie = prev && prev.c === s.customer ? prev : {c: s.customer, ok: false, at: 0};
    return json({added, ...publicWallet(w)}, 200, {'Set-Cookie': sessionCookie(cookie)});
  } catch (err) {
    return fail(err);
  }
}
