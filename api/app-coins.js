// POST /api/app-coins {jws} (iOS) or {purchaseToken} (Android) – a coin pack bought in the app.
// The purchase is checked with Apple's signature or with Google Play, then its coins go into
// the wallet of the session (Authorization: Bearer …). Without a session the buyer gets a new
// wallet and its token; signing in with an email later moves it into that profile.
// The app finishes (iOS) or consumes (Android) the purchase only after this answered ok, and
// sends unfinished ones again on every start, so a lost connection never costs coins.
import {configured, readSession, sessionToken, json, fail} from './_lib.js';
import {readWallet} from './_wallet.js';
import {COIN_PRODUCTS, creditAppPurchase} from './_appcoins.js';
import {verifyAppleJws, BUNDLE_ID} from './apple.js';
import {verifyPlayProduct} from './_play.js';

const units = n => Math.min(10, Math.max(1, Number(n) || 1));

function applePurchase(jws) {
  let t;
  try { t = verifyAppleJws(jws); } catch (err) {
    console.error('apple coins jws', err.message);
    return {error: 'This purchase could not be verified.', status: 400};
  }
  const coins = Object.hasOwn(COIN_PRODUCTS, t.productId) ? COIN_PRODUCTS[t.productId] : 0;
  if (t.bundleId !== BUNDLE_ID || !coins || !/^\d{1,30}$/.test(String(t.transactionId || ''))) return {error: 'Unknown product.', status: 400};
  if (t.revocationDate) return {error: 'This purchase was refunded.', status: 410};
  return {ref: 'ap_' + t.transactionId, product: t.productId, coins: coins * units(t.quantity), test: t.environment !== 'Production'};
}

async function playPurchase(token) {
  const v = await verifyPlayProduct(token);
  if (v.error) return v;
  const coins = Object.hasOwn(COIN_PRODUCTS, v.product) ? COIN_PRODUCTS[v.product] : 0;
  if (!coins) return {error: 'Unknown product.', status: 400};
  return {ref: 'gp_' + v.order, product: v.product, coins: coins * units(v.quantity), test: v.test};
}

export async function POST(request) {
  if (!configured()) return json({error: 'Coins are not available right now.'}, 503);
  const {jws, purchaseToken} = await request.json().catch(() => ({}));
  try {
    const p = jws ? applePurchase(jws) : await playPurchase(purchaseToken);
    // final: sending it again will not help, the app may finish the purchase.
    if (p.error) return json({error: p.error, final: p.status === 410}, p.status);
    const session = readSession(request);
    let customer = session && session.c ? session.c : null;
    if (customer && (await readWallet(customer)).deleted) customer = null; // deleted account: a new wallet
    const r = await creditAppPurchase({...p, customer});
    if (r.busy) return json({error: 'This purchase is being processed. Your coins show up in a moment.'}, 409);
    // The token of a wallet without an email goes to whoever holds the purchase. A wallet
    // with an email is opened only by its own session or the emailed code.
    const token = r.guest && !customer ? {token: sessionToken({c: r.wallet.id, ok: false, at: 0})} : {};
    return json({ok: true, added: r.added, ...token});
  } catch (err) {
    return fail(err);
  }
}
