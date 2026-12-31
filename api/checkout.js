// POST /api/checkout – starts a Stripe Checkout for Premium: monthly, or yearly with {plan: 'year'}.
import {configured, priceId, yearPriceId, stripe, json, fail, SITE} from './_lib.js';
import {checkoutMeta, startCountry} from './_meta.js';

const CONSENT = 'I agree to the [terms](https://www.buckswood.art/agb) and want Premium to start right away. I know that this ends my [right of withdrawal](https://www.buckswood.art/widerruf).';

export async function POST(request) {
  if (!configured()) return json({error: 'Premium is not open yet.'}, 503);
  const body = await request.json().catch(() => ({}));
  const yearly = body.plan === 'year';
  if (yearly && !yearPriceId()) return json({error: 'The yearly plan is not available yet. Please choose monthly.'}, 400);
  // The episode on screen when the buyer chose Premium, so the ELAT intranet can count new
  // subscriptions per series (api/elat-stats.js). Coin checkouts carry it in cancel_url.
  const ep = typeof body.ep === 'string' && /^[a-z0-9-]{1,80}$/.test(body.ep) ? body.ep : undefined;
  try {
    const session = await stripe('POST', '/checkout/sessions', {
      mode: 'subscription',
      line_items: [{price: yearly ? yearPriceId() : priceId(), quantity: 1}],
      success_url: SITE + '/premium?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: SITE + '/#plans',
      allow_promotion_codes: true,
      locale: 'auto',
      // Meta Pixel consent and cookies, for the Conversions API after payment (api/_meta.js).
      metadata: {...checkoutMeta(request, body), plan: yearly ? 'year' : 'month', ep, land: startCountry(request)},
      subscription_data: {metadata: {plan: yearly ? 'year' : 'month'}},
      // Digital content: the buyer agrees to the terms and to Premium starting now,
      // which ends the right of withdrawal (§ 356 Abs. 5 BGB).
      // STRIPE_TOS_CONSENT=1 turns this into a required checkbox; it needs the terms URL
      // in Stripe (Settings → Public details), which only exists once the business
      // profile is complete. Until then the same text sits above the pay button.
      ...(process.env.STRIPE_TOS_CONSENT === '1'
        ? {
            consent_collection: {terms_of_service: 'required'},
            custom_text: {terms_of_service_acceptance: {message: CONSENT}}
          }
        : {custom_text: {submit: {message: 'By subscribing: ' + CONSENT}}}),
      ...(process.env.STRIPE_AUTOMATIC_TAX === '1' ? {automatic_tax: {enabled: true}} : {})
    });
    return json({url: session.url});
  } catch (err) {
    return fail(err);
  }
}
