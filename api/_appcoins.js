// Coin packs bought in the phone apps (Apple in-app purchase, Google Play). Not a route.
// The coins go into the same wallet as packs from the website (api/_wallet.js), so one
// balance works in both apps and on buckswood.art once the buyer signs in with an email.
//
// Every store purchase may pay out once, ever, whichever wallet asks. The wallet remembers
// only its last few packs, so each purchase also gets a ledger entry: an archived Stripe
// product whose id is the store's own transaction number. Stripe refuses a second product
// with the same id, which makes the entry a lock. Archived products are never for sale.
import {stripe} from './_lib.js';
import {readWallet, writeWallet} from './_wallet.js';

// Keep in sync with app/www/app.js and the products in App Store Connect and Play Console.
export const COIN_PRODUCTS = {
  'art.buckswood.coins.300': 300,
  'art.buckswood.coins.800': 800,
  'art.buckswood.coins.1950': 1950
};
export const isAppPurchase = id => /^(ap|gp)_/.test(id);
const BUSY_MS = 20000;

async function claim(ref, info) {
  try {
    return {entry: await stripe('POST', '/products', {
      id: ref, name: `App purchase: ${info.coins} coins`, active: false,
      metadata: {kind: 'app-coins', ...info, at: Date.now()}
    }), first: true};
  } catch (err) {
    if (err.status !== 400) throw err;
    // Taken: this purchase was sent before. No such entry: Stripe refused for another reason,
    // and that reason is the one worth reporting.
    const entry = await stripe('GET', '/products/' + ref).catch(e => { throw e.status === 404 ? err : e; });
    return {entry, first: false};
  }
}

// ref: 'ap_<Apple transaction>' or 'gp_<Google order>'. customer: the asking wallet or null.
// → {wallet, added, guest} or {busy: true}. guest: the wallet has no email yet.
export async function creditAppPurchase({ref, coins, product, test, customer}) {
  // Google's order numbers have a dot (GPA.1234-…), Stripe ids take only letters, digits, - and _.
  ref = ref.replace(/[^\w-]/g, '-');
  let {entry, first} = await claim(ref, {coins, product, test: test ? '1' : '0', wallet: customer || undefined});
  const md = entry.metadata || {};
  if (!first && md.done) {
    const w = await readWallet(md.wallet);
    return {wallet: w, added: 0, guest: !w.email};
  }
  // Two requests for one purchase at the same moment: the second one comes back later.
  if (!first && Date.now() - Number(md.at) < BUSY_MS) return {busy: true};
  // An earlier try may have stopped after the coins were written.
  if (!first && md.wallet) {
    const w = await readWallet(md.wallet);
    if (w.credited.includes(ref)) { await done(ref, w.id); return {wallet: w, added: 0, guest: !w.email}; }
  }
  // No session: the buyer gets a wallet without a name or email (the stores do not allow
  // forcing a sign-in to buy). Same purchase, same customer, however often it is sent.
  const id = customer || md.wallet
    || (await stripe('POST', '/customers', {description: 'Coins from the app (no email yet)', metadata: {source: 'app'}}, 'app-coins-' + ref)).id;
  await stripe('POST', '/products/' + ref, {metadata: {wallet: id, at: Date.now()}});
  const w = await readWallet(id);
  w.coins += coins;
  w.credited.push(ref);
  await writeWallet(id, w);
  await done(ref, w.id);
  console.log('app coins credited', {ref, customer: w.id, coins, test: Boolean(test)});
  return {wallet: w, added: coins, guest: !w.email};
}

async function done(ref, wallet) {
  // The coins are in the wallet and the wallet names the purchase, so a failure here only
  // means that a repeat has to look there.
  try { await stripe('POST', '/products/' + ref, {metadata: {wallet, done: new Date().toISOString()}}); } catch (err) { console.error('app coins ledger', ref, err); }
}
