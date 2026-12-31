// Deletes a Buckswood account. Not a route ("_" prefix), used by /api/delete-account.
// An account is a Stripe customer (email, coins, unlocked episodes, Premium), plus the older
// customers that were merged into it (api/_profile.js). Deleting a customer in Stripe removes
// its email and metadata and ends its subscriptions at once. Payment records stay, because
// tax law requires them. A Google Play or App Store subscription has to be cancelled there.
import {stripe, activeSubscription} from './_lib.js';
import {readWallet} from './_wallet.js';

const quote = s => String(s).replace(/['\\]/g, '');

async function sameEmail(email) {
  const found = new Set();
  const add = list => list.data.forEach(c => { if (String(c.email || '').toLowerCase() === email.toLowerCase()) found.add(c.id); });
  for (const e of new Set([email, email.toLowerCase()])) add(await stripe('GET', '/customers', {email: e, limit: 100}));
  add(await stripe('GET', '/customers/search', {query: `email:'${quote(email)}'`, limit: 100}));
  return found;
}

async function remove(id) {
  try {
    await stripe('DELETE', '/customers/' + id);
  } catch (err) {
    if (err.status !== 404) throw err; // already gone
  }
}

// everything: the viewer opened the emailed link, which proves the address, so every customer
// with that address goes. Otherwise only the wallet of this session goes, because an address
// typed at the checkout is not proof of owning it.
// → {deleted, email, rest, play}. rest: other customers with this address are left.
export async function deleteAccount(customer, everything) {
  const w = await readWallet(customer);
  if (w.deleted) return {deleted: true, email: '', rest: false, play: false};
  const same = w.email ? await sameEmail(w.email) : new Set();
  same.delete(w.id);
  const roots = everything ? [...same, w.id] : [w.id]; // the session's own customer last, so a retry still works
  const sub = await activeSubscription(w.id).catch(() => null);
  let n = 0;
  for (const id of roots) {
    const merged = await stripe('GET', '/customers/search', {query: `metadata['merged_into']:'${quote(id)}'`, limit: 100});
    for (const c of merged.data) if (c.id !== id) { same.delete(c.id); await remove(c.id); n++; }
    await remove(id);
    n++;
  }
  console.log('account deleted', {customer: w.id, customers: n});
  return {deleted: true, email: w.email, rest: !everything && same.size > 0, other: [...same][0] || '', play: Boolean(sub && sub.play)};
}
