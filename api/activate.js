// GET /api/activate?session_id=cs_… – called after Checkout.
// Premium (subscription): sets the Premium cookie and, once per subscription, emails a
//   welcome with a sign-in link for other devices.
// Coins (payment): credits the pack once. If the buyer's email already has Premium on
//   another customer (bought coins on a new device by mistake), emails that customer a
//   sign-in link and tells the owner, so the coins can be refunded.
import {configured, stripe, json, fail, sessionCookie, sessionToken, readSession} from './_lib.js';
import {readWallet, writeWallet, publicWallet} from './_wallet.js';
import {mailConfigured, sendMail, OWNER} from './_mail.js';
import {sendWelcome, sendLoginLink, sendCoinReceipt, premiumCustomerFor} from './_signin.js';
import {purchaseEvents, sendPurchase} from './_meta.js';

export async function GET(request) {
  if (!configured()) return json({premium: false}, 503);
  const id = new URL(request.url).searchParams.get('session_id') || '';
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json({premium: false, error: 'Unknown checkout.'}, 400);
  try {
    const s = await stripe('GET', '/checkout/sessions/' + id);
    if (s.status !== 'complete' || !s.customer) return json({premium: false, error: 'The payment is not finished yet.'}, 402);
    const email = s.customer_details?.email || '';
    if (s.mode !== 'payment') {
      await welcomeOnce(s, email);
      const track = await trackOnce(s, email);
      return json({premium: true, track}, 200, {'Set-Cookie': sessionCookie({c: s.customer, ok: true, at: Date.now()})});
    }
    if (s.payment_status !== 'paid') return json({premium: false, error: 'The payment is not finished yet.'}, 402);
    const w = await readWallet(s.customer);
    const added = w.credited.includes(id) ? 0 : parseInt(s.metadata?.coins || '0', 10) || 0;
    let premiumElsewhere = false;
    if (added) {
      w.coins += added;
      w.credited.push(id);
      await writeWallet(s.customer, w);
      // Marks the checkout itself (the wallet keeps only its last packs), see /api/login.
      await stripe('POST', '/checkout/sessions/' + id, {metadata: {credited: new Date().toISOString()}}).catch(err => console.error('credited flag failed', err));
      premiumElsewhere = await flagPremiumBuyer(s, email);
      if (!premiumElsewhere) await coinReceipt(s, email, added, w.coins);
    }
    const track = added ? await trackOnce(s, email) : [];
    // Keep a known Premium state for the same customer; otherwise /api/me checks Stripe next time.
    const prev = readSession(request);
    const cookie = prev && prev.c === s.customer ? prev : {c: s.customer, ok: false, at: 0};
    // The token is a fallback for browsers that drop the cookie (the page keeps it and
    // sends it as a bearer token), so the coins never vanish after paying.
    return json({added, premiumElsewhere, track, token: sessionToken(cookie), ...publicWallet(w)}, 200, {'Set-Cookie': sessionCookie(cookie)});
  } catch (err) {
    return fail(err);
  }
}

// After a coin pack: a receipt with a sign-in link, so the buyer can get the coins back in
// any browser (cookies blocked, private window, Instagram's browser, another device).
async function coinReceipt(s, email, added, balance) {
  if (!email || !mailConfigured()) return;
  try {
    await sendCoinReceipt({customer: s.customer, email, added, balance});
  } catch (err) {
    console.error('coin receipt failed', err);
  }
}

// The welcome mail goes out once: the subscription remembers it in its metadata.
async function welcomeOnce(s, email) {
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
async function flagPremiumBuyer(s, email) {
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
async function trackOnce(s, email) {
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
