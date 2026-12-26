// POST /api/google {purchaseToken, productId} – Premium bought in the Android app through
// Google Play Billing. We ask Google Play (api/_play.js) whether the token belongs to an
// active Premium subscription of our app, and answer with the same kind of signed session
// token as /api/apple: it remembers when the subscription ends (ax), and the app sends its
// purchase again on every start, so renewals and cancellations follow.
//
// Website too: when the app is also signed in with an email (Authorization: Bearer <website
// session>), the subscription is linked to that profile (Stripe customer metadata gp_*), so
// the same Premium works on buckswood.art. activeSubscription in _lib.js then counts it and
// asks Google again once the stored end date has passed. One subscription belongs to one
// profile only.
import {json, sessionToken, readSession, stripe} from './_lib.js';
import {PREMIUM_PRODUCTS, verifyPlay, tokenMetadata} from './_play.js';

export async function POST(request) {
  if (!process.env.SESSION_SECRET) return json({error: 'Not available right now.'}, 503);
  const {purchaseToken, productId} = await request.json().catch(() => ({}));
  if (productId && !PREMIUM_PRODUCTS.includes(productId)) return json({error: 'Unknown product.'}, 400);
  const v = await verifyPlay(purchaseToken);
  if (v.error) return json({error: v.error}, v.status);
  const token = sessionToken({c: null, ax: v.expires, ot: 'gp:' + v.order, ok: v.active, at: Date.now()});
  const linked = v.active ? await link(readSession(request), purchaseToken, v) : false;
  return json({ok: true, premium: v.active, expires: v.expires ? new Date(v.expires).toISOString() : null, token, linked});
}

async function link(session, purchaseToken, v) {
  if (!session || !session.c || session.ax !== undefined || !v.order) return false;
  try {
    const hit = await stripe('GET', '/customers/search', {query: `metadata['gp_order']:'${v.order.replace(/['\\]/g, '')}'`, limit: 10});
    const other = hit.data.find(c => c.id !== session.c && !c.metadata?.merged_into);
    if (other) { console.log('play link refused: order already linked', {order: v.order, to: other.id, wanted: session.c}); return false; }
    await stripe('POST', '/customers/' + session.c, {metadata: {gp_order: v.order, gp_exp: String(v.expires), ...tokenMetadata(purchaseToken)}});
    return true;
  } catch (err) {
    console.error('play link failed', err);
    return false;
  }
}
