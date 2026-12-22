// Coins for watching a video ad (Google rewarded ad, see assets/rewarded.js).
// POST /api/ad-reward {}       → {ticket}: the viewer pressed the button, the ad starts now
// POST /api/ad-reward {ticket} → credits AD_COINS once Google granted the reward in the browser
// Google has no server-to-server confirmation for rewarded ads on websites, so the browser's
// word is limited here: a signed ticket, a minimum time, one credit per ticket and at most
// ADS_PER_DAY ads per wallet and day.
import crypto from 'node:crypto';
import {configured, readSession, stripe, signTicket, verifyTicket, sessionCookie, sessionToken, json, fail} from './_lib.js';
import {AD_COINS, adsToday, adsLeft, addAdReward, readWallet, writeWallet, publicWallet} from './_wallet.js';

const MIN_MS = 5000;           // no rewarded ad is granted faster
const MAX_MS = 15 * 60 * 1000; // a ticket is for one ad, not for later

// Viewers without a wallet get one (a Stripe customer without email) with their first reward.
// A brake against scripts that would fill Stripe with empty customers; per server instance.
const NEW_WALLETS_PER_HOUR = 20;
const fresh = new Map();
function tooManyNew(request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const hour = Math.floor(Date.now() / 3600000);
  if (fresh.size > 5000) fresh.clear();
  const seen = fresh.get(ip);
  const n = seen && seen.hour === hour ? seen.n + 1 : 1;
  fresh.set(ip, {hour, n});
  return n > NEW_WALLETS_PER_HOUR;
}

export async function POST(request) {
  if (!configured()) return json({error: 'Coins are not available yet.'}, 503);
  const {ticket} = await request.json().catch(() => ({}));
  const session = readSession(request);
  if (session && (session.ok || session.ax !== undefined)) return json({error: 'Premium has no ads: every episode is included.'}, 403);
  const customer = session ? session.c : '';
  try {
    if (!ticket) {
      const w = customer ? await readWallet(customer) : null;
      if (w && adsLeft(w) < 1) return json({error: 'That was the last ad for today. Come back tomorrow.', ...publicWallet(w)}, 429);
      return json({ticket: signTicket({n: crypto.randomBytes(12).toString('base64url'), t: Date.now(), c: customer})});
    }
    const data = verifyTicket(ticket);
    const age = data ? Date.now() - data.t : -1;
    if (!data || data.c !== customer && data.c || age < MIN_MS || age > MAX_MS) return json({error: 'This ad could not be counted. Please try again.'}, 400);
    let id = customer;
    if (!id) {
      if (tooManyNew(request)) return json({error: 'Too many requests. Please try again later.'}, 429);
      // Same ticket, same customer: repeating the request never opens a second wallet.
      id = (await stripe('POST', '/customers', {description: 'Coins from ads (no purchase yet)', metadata: {source: 'ad'}}, 'ad-' + data.n)).id;
    }
    const w = await readWallet(id);
    // Tickets count in order, so neither this one nor an older one works again.
    if (data.t <= adsToday(w).last) return json({error: 'This ad was already counted.', ...publicWallet(w)}, 409);
    if (adsLeft(w) < 1) return json({error: 'That was the last ad for today. Come back tomorrow.', ...publicWallet(w)}, 429);
    addAdReward(w, data.t);
    await writeWallet(id, w);
    const body = {ok: true, added: AD_COINS, ...publicWallet(w)};
    if (customer) return json(body);
    const s = {c: w.id, ok: false, at: Date.now()};
    // The token is the fallback for browsers that drop the cookie (assets/catalog.js keeps it).
    return json({...body, token: sessionToken(s)}, 200, {'Set-Cookie': sessionCookie(s)});
  } catch (err) {
    return fail(err);
  }
}
