// GET /api/me – is this browser a Premium member, and what is in its coin wallet?
// Re-checks the subscription with Stripe every few hours.
import {configured, readSession, hasSessionCookie, needsRecheck, activeSubscription, sessionCookie, sessionToken, fromBearer, clearedCookie, json, yearlyOn} from './_lib.js';
import {readWallet, publicWallet} from './_wallet.js';

async function wallet(customer) {
  try {
    const w = await readWallet(customer);
    return {id: w.id, deleted: w.deleted, email: w.email, ...publicWallet(w)};
  } catch (err) { console.error(err); return {id: customer, coins: 0, unlocked: []}; }
}

export async function GET(request) {
  if (!configured()) return json({premium: false, checkout: false});
  const session = readSession(request);
  if (!session) {
    // Drop a stale cookie (for example one from Stripe test mode) so the browser starts fresh.
    const headers = hasSessionCookie(request) ? {'Set-Cookie': clearedCookie()} : {};
    return json({premium: false, checkout: true, yearly: yearlyOn(), coins: 0, unlocked: []}, 200, headers);
  }
  if (session.ax !== undefined) return json({premium: session.ok, checkout: true, yearly: yearlyOn(), member: true, apple: true, coins: 0, unlocked: []});
  const {id, deleted, ...w} = await wallet(session.c);
  // The account was deleted (api/delete-account.js), maybe on another device: start fresh.
  if (deleted) return json({premium: false, checkout: true, yearly: yearlyOn(), gone: true, coins: 0, unlocked: []}, 200, {'Set-Cookie': clearedCookie()});
  // This browser's customer was merged into the buyer's profile: follow it from now on.
  const moved = id !== session.c;
  if (!moved && !needsRecheck(session)) return json({premium: session.ok, checkout: true, yearly: yearlyOn(), member: true, ...w});
  try {
    const sub = await activeSubscription(id);
    const fresh = {c: id, ok: Boolean(sub), at: Date.now()};
    // The apps store the refreshed session themselves; browsers get it as a cookie.
    if (fromBearer(request) && !hasSessionCookie(request)) return json({premium: fresh.ok, checkout: true, yearly: yearlyOn(), member: true, token: sessionToken(fresh), ...w});
    return json({premium: fresh.ok, checkout: true, yearly: yearlyOn(), member: true, token: sessionToken(fresh), ...w}, 200, {'Set-Cookie': sessionCookie(fresh)});
  } catch (err) {
    // Stripe unreachable: keep the last known state instead of locking a paying member out.
    console.error(err);
    return json({premium: session.ok, checkout: true, yearly: yearlyOn(), member: true, ...w});
  }
}

export function DELETE() {
  return json({premium: false}, 200, {'Set-Cookie': clearedCookie()});
}
