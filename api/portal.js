// POST /api/portal – opens the Stripe customer portal (invoices, payment method, cancel).
import {configured, readSession, stripe, json, fail, SITE} from './_lib.js';
import {readWallet} from './_wallet.js';

export async function POST(request) {
  if (!configured()) return json({error: 'Premium is not open yet.'}, 503);
  const session = readSession(request);
  if (!session || !session.c) return json({error: 'No Premium membership in this browser.'}, 401);
  try {
    const {id} = await readWallet(session.c); // the profile's customer, after a merge
    const portal = await stripe('POST', '/billing_portal/sessions', {customer: id, return_url: SITE + '/account'});
    return json({url: portal.url});
  } catch (err) {
    return fail(err);
  }
}
