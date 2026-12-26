// Customer profile: one per email address. Every checkout makes or reuses a Stripe customer
// per browser, so one buyer can end up with several. When the buyer opens a sign-in link
// (which proves the email), all customers with that address become one profile: coins and
// unlocked episodes move to one customer, the others point to it (metadata.merged_into) so
// browsers that still hold them follow along (api/_wallet.js readWallet).
// The checkout email alone is never trusted: nothing is merged before a sign-in link.
import {stripe, activeSubscription} from './_lib.js';
import {readWallet, writeWallet} from './_wallet.js';
import {isAppPurchase} from './_appcoins.js';

// Returns the profile's customer id.
export async function mergeProfile(customer) {
  const start = await readWallet(customer); // follows an earlier merge
  const email = (start.email || '').trim();
  if (!email) return start.id;
  const found = new Map();
  for (const e of new Set([email, email.toLowerCase()])) {
    const list = await stripe('GET', '/customers', {email: e, limit: 100});
    for (const c of list.data) if (!c.metadata?.merged_into) found.set(c.id, c);
  }
  // The list above matches the exact spelling; search also finds U2S8…@gmail.com for u2s8…@gmail.com.
  try {
    const hit = await stripe('GET', '/customers/search', {query: `email:'${email.replace(/['\\]/g, '')}'`, limit: 100});
    for (const c of hit.data) {
      if (!c.metadata?.merged_into && String(c.email || '').toLowerCase() === email.toLowerCase()) found.set(c.id, c);
    }
  } catch (err) {
    console.error('customer search failed', err);
  }
  if (!found.has(start.id)) found.set(start.id, {id: start.id, created: 0, metadata: {}});
  for (const id of found.keys()) await creditMissed(id);
  if (found.size === 1) return start.id;
  // The profile lives on the customer with Premium, else the oldest one.
  const all = [...found.values()].sort((a, b) => a.created - b.created);
  const subs = new Set();
  for (const c of all) if (await activeSubscription(c.id)) subs.add(c.id);
  const main = all.find(c => subs.has(c.id)) || all[0];
  const w = await readWallet(main.id);
  // A second customer with its own running subscription stays as it is, so that
  // subscription can still be managed and cancelled.
  const others = all.filter(c => c.id !== main.id && !subs.has(c.id));
  const moved = [];
  for (const o of others) {
    const ow = await readWallet(o.id);
    if (ow.id !== o.id) continue;
    w.coins += ow.coins;
    for (const ep of ow.unlocked) if (!w.unlocked.includes(ep)) w.unlocked.push(ep);
    w.credited.push(...ow.credited.filter(id => !w.credited.includes(id)));
    moved.push(o.id);
  }
  // The profile is written first: if the second step fails, coins are doubled, never lost.
  await writeWallet(main.id, w);
  const empty = {coins: '0', cs: '', ad: '', merged_into: main.id};
  for (let i = 0; i < 10; i++) empty['u' + i] = '';
  for (const id of moved) await stripe('POST', '/customers/' + id, {metadata: empty});
  console.log('profile merged', {main: main.id, moved});
  return main.id;
}

// A wallet that only holds coins from ads or from the phone apps has no email, so mergeProfile never finds it. When
// its browser signs in (or pays), move it into that profile, so earned coins are not lost.
export async function absorbAnonymous(session, into) {
  if (!session || !session.c || session.c === into) return;
  try {
    const from = await readWallet(session.c);
    const to = await readWallet(into);
    if (from.email || from.id === to.id || from.credited.some(id => !isAppPurchase(id))) return;
    to.coins += from.coins;
    for (const ep of from.unlocked) if (!to.unlocked.includes(ep)) to.unlocked.push(ep);
    to.credited.push(...from.credited.filter(id => !to.credited.includes(id)));
    await writeWallet(to.id, to);
    const empty = {coins: '0', cs: '', ad: '', merged_into: to.id};
    for (let i = 0; i < 10; i++) empty['u' + i] = '';
    await stripe('POST', '/customers/' + from.id, {metadata: empty});
    console.log('anonymous wallet moved', {from: from.id, to: to.id, coins: from.coins});
  } catch (err) {
    console.error('moving ad wallet failed', err);
  }
}

// Coin packs that were paid but never credited, because the buyer did not come back from
// Stripe (Instagram's browser, closed tab): credit them when the buyer signs in.
const MARKED_SINCE = 1797325200; // 2026-12-15 09:00 UTC, from then on every credited pack is marked
export async function creditMissed(customer) {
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
