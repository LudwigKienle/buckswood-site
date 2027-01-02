// Fulfilment after a paid checkout, shared by /api/activate (buyer comes back from Stripe)
// and /api/stripe-webhook (Stripe tells us directly, also when the buyer never comes back,
// e.g. in Instagram's browser). Every step runs once, whichever path gets there first.
import {stripe} from './_lib.js';
import {readWallet, writeWallet} from './_wallet.js';
import {mailConfigured, sendMail, OWNER} from './_mail.js';
import {sendWelcome, sendLoginLink, sendCoinReceipt, premiumCustomerFor} from './_signin.js';
import {purchaseEvents, sendPurchase} from './_meta.js';
import {rewardReferral} from './_referral.js';

// Credits a paid coin pack once. The wallet remembers its last packs (cs) and the checkout
// itself is marked (metadata.credited), so neither path credits it twice.
export async function creditPack(s) {
  const email = s.customer_details?.email || '';
  const w = await readWallet(s.customer);
  const coins = parseInt(s.metadata?.coins || '0', 10) || 0;
  if (!coins || w.credited.includes(s.id) || s.metadata?.credited) return {added: 0, wallet: w, premiumElsewhere: false};
  const firstPack = w.credited.length === 0;
  w.coins += coins;
  w.credited.push(s.id);
  await writeWallet(s.customer, w);
  // Came with a friend's invite link: bonus coins for both (api/_referral.js).
  const bonus = await rewardReferral(s, w, firstPack);
  w.coins += bonus;
  await stripe('POST', '/checkout/sessions/' + s.id, {metadata: {credited: new Date().toISOString()}}).catch(err => console.error('credited flag failed', err));
  const premiumElsewhere = await flagPremiumBuyer(s, email);
  if (!premiumElsewhere) await coinReceipt(s, email, coins + bonus, w.coins);
  return {added: coins + bonus, wallet: w, premiumElsewhere};
}

// After a coin pack: a receipt with a sign-in link, so the buyer can get the coins back in
// any browser (cookies blocked, private window, Instagram's browser, another device).
export async function coinReceipt(s, email, added, balance) {
  if (!email || !mailConfigured()) return;
  try {
    await sendCoinReceipt({customer: s.customer, email, added, balance});
  } catch (err) {
    console.error('coin receipt failed', err);
  }
}

// The welcome mail goes out once: the subscription remembers it in its metadata.
export async function welcomeOnce(s, email) {
  if (!email || !s.subscription || !mailConfigured()) return;
  try {
    const subId = typeof s.subscription === 'string' ? s.subscription : s.subscription.id;
    const sub = await stripe('GET', '/subscriptions/' + subId);
    if (sub.metadata?.welcome_sent) return;
    await stripe('POST', '/subscriptions/' + subId, {metadata: {welcome_sent: new Date().toISOString()}});
    await sendWelcome({customer: s.customer, email});
  } catch (err) {
    console.error('welcome mail failed', err);
  }
}

// The checkout email is not verified, so it never signs anyone in directly: the link goes
// to the Premium customer's own inbox.
export async function flagPremiumBuyer(s, email) {
  if (!mailConfigured()) return false;
  try {
    const premium = await premiumCustomerFor(email, s.customer);
    if (!premium) return false;
    await sendLoginLink({customer: premium.id, email: premium.email || email, minutes: 24 * 60});
    const amount = ((s.amount_total || 0) / 100).toFixed(2) + ' ' + String(s.currency || '').toUpperCase();
    await sendMail({
      to: OWNER,
      subject: 'Premium-Kunde hat Coins gekauft (Erstattung prüfen)',
      text: `${email} hat ein aktives Premium-Abo (${premium.id}), aber auf einem anderen Gerät Coins gekauft: ${amount}, Checkout ${s.id}, Zahlung ${s.payment_intent || '–'}.\n\nDer Kunde hat automatisch einen Anmelde-Link bekommen. Die Coins sind auf dem neuen Kundenkonto ${s.customer} gutgeschrieben. Erstattung bei Bedarf im Stripe-Dashboard unter Zahlungen.`
    });
    console.log('premium buyer bought coins', {checkout: s.id, premium: premium.id});
    return true;
  } catch (err) {
    console.error('premium buyer check failed', err);
    return false;
  }
}

// Meta Pixel + Conversions API: report a checkout once. The checkout remembers it in its
// metadata; the browser gets the same events (same IDs) to fire them with the pixel.
export async function trackOnce(s, email) {
  if (s.metadata?.meta_sent) return [];
  const events = purchaseEvents(s);
  try {
    await stripe('POST', '/checkout/sessions/' + s.id, {metadata: {meta_sent: new Date().toISOString()}});
  } catch (err) {
    console.error('meta flag failed', err);
  }
  await sendPurchase(s, events, email);
  return events;
}
