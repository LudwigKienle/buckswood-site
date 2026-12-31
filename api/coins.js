// POST /api/coins {pack, back} – starts a Stripe Checkout for a coin pack.
// After paying, Stripe sends the viewer to /watch?paid=cs_…#<back>, which calls /api/activate
// ({to:'story'} with back = a series: to /story?s=<back>&paid=cs_… instead).
import {configured, readSession, stripe, json, fail, SITE} from './_lib.js';
import {PACKS, EP_COINS} from './_wallet.js';
import {checkoutMeta, startCountry} from './_meta.js';
import {CODE} from './_referral.js';

const CONSENT = 'I agree to the [terms](https://www.buckswood.art/agb) and want the coins credited right away. I know that this ends my [right of withdrawal](https://www.buckswood.art/widerruf).';

export async function POST(request) {
  if (!configured()) return json({error: 'Coins are not on sale yet.'}, 503);
  const body = await request.json().catch(() => ({}));
  const pack = PACKS[body.pack];
  if (!pack) return json({error: 'Unknown coin pack.'}, 400);
  const back = typeof body.back === 'string' && /^[a-z0-9-]{1,80}$/.test(body.back) ? body.back : '';
  // From the story chat (/story?s=<series>) the buyer goes back there instead of the player.
  const story = body.to === 'story' && back;
  const session = readSession(request);
  // Invite code from a friend's link (/?ref=…), see api/_referral.js.
  const ref = typeof body.ref === 'string' && CODE.test(body.ref.toUpperCase()) ? body.ref.toUpperCase() : '';
  try {
    const s = await stripe('POST', '/checkout/sessions', {
      mode: 'payment',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: pack.cents,
          product_data: {
            name: `${pack.coins} Buckswood Coins`,
            description: `Unlocks ${Math.floor(pack.coins / EP_COINS)} episodes (${EP_COINS} coins each)`
          }
        }
      }],
      // Coins belong to the Stripe customer in this browser's cookie, or to a new one.
      ...(session && session.c ? {customer: session.c} : {customer_creation: 'always'}),
      metadata: {coins: pack.coins, ...(ref ? {ref} : {}), ...checkoutMeta(request, body), land: startCountry(request)},
      success_url: story ? SITE + '/story?s=' + back + '&paid={CHECKOUT_SESSION_ID}' : SITE + '/watch?paid={CHECKOUT_SESSION_ID}#' + back,
      cancel_url: story ? SITE + '/story?s=' + back : SITE + '/watch#' + back,
      locale: 'auto',
      // Shows the price in the buyer's own currency (e.g. EUR in NL/BE/AT), which
      // unlocks local methods like iDEAL, Bancontact and EPS that don't take USD.
      adaptive_pricing: {enabled: true},
      ...(process.env.STRIPE_TOS_CONSENT === '1'
        ? {
            consent_collection: {terms_of_service: 'required'},
            custom_text: {terms_of_service_acceptance: {message: CONSENT}}
          }
        : {custom_text: {submit: {message: 'By paying: ' + CONSENT}}}),
      ...(process.env.STRIPE_AUTOMATIC_TAX === '1' ? {automatic_tax: {enabled: true}} : {})
    });
    return json({url: s.url});
  } catch (err) {
    return fail(err);
  }
}
