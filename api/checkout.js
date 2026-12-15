// POST /api/checkout – starts a Stripe Checkout for the monthly Premium subscription.
import {configured, priceId, stripe, json, fail, SITE} from './_lib.js';
import {checkoutMeta} from './_meta.js';

const CONSENT = 'I agree to the [terms](https://www.buckswood.art/agb) and want Premium to start right away. I know that this ends my [right of withdrawal](https://www.buckswood.art/widerruf).';

export async function POST(request) {
  if (!configured()) return json({error: 'Premium is not open yet.'}, 503);
  const body = await request.json().catch(() => ({}));
  try {
    const session = await stripe('POST', '/checkout/sessions', {
      mode: 'subscription',
      line_items: [{price: priceId(), quantity: 1}],
      success_url: SITE + '/premium?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: SITE + '/#plans',
      allow_promotion_codes: true,
      locale: 'auto',
      // Meta Pixel consent and cookies, for the Conversions API after payment (api/_meta.js).
      metadata: checkoutMeta(request, body),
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
