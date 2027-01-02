// Refer a friend: every customer gets an invite link (/?ref=<code>). When a new viewer opens it
// and then buys their first coin pack, both get free coins: the friend REF_FRIEND_COINS on top
// of the pack, the one who invited REF_COINS. Files starting with "_" are not routes.
//
// Stored in Stripe customer metadata like the wallet (no database):
//   ref        this customer's own invite code
//   ref_by     on the friend: the code they came with (set once, so a friend counts once)
//   ref_n      on the one who invited: how many friends paid so far
import {stripe} from './_lib.js';
import {readWallet, writeWallet, EP_COINS} from './_wallet.js';
import {mailConfigured, sendMail} from './_mail.js';

export const REF_COINS = 3 * EP_COINS;     // 90 coins = 3 episodes for the one who invited
export const REF_FRIEND_COINS = EP_COINS;  // 30 coins = 1 episode for the new friend
export const REF_MAX = 50;                 // friends that pay out per customer
export const CODE = /^[A-Z2-9]{8}$/;

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I
function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join('');
}

// The customer's invite code, created on first use. Follows a merged profile (readWallet).
export async function codeFor(customer) {
  const w = await readWallet(customer);
  const c = await stripe('GET', '/customers/' + w.id);
  if (CODE.test(c.metadata?.ref || '')) return {code: c.metadata.ref, friends: parseInt(c.metadata.ref_n || '0', 10) || 0};
  const code = newCode();
  await stripe('POST', '/customers/' + w.id, {metadata: {ref: code}});
  return {code, friends: 0};
}

async function findByCode(code) {
  const hit = await stripe('GET', '/customers/search', {query: `metadata['ref']:'${code}'`, limit: 2});
  return hit.data?.[0] || null;
}

// Called once a coin pack is credited (api/_fulfill.js). `firstPack` says the friend had no
// earlier pack. Returns the bonus coins the friend got. Never throws: a referral problem must not break the purchase itself.
export async function rewardReferral(s, friendWallet, firstPack) {
  const code = String(s.metadata?.ref || '').toUpperCase();
  if (!CODE.test(code) || !firstPack) return 0;
  try {
    const friend = await stripe('GET', '/customers/' + friendWallet.id);
    if (friend.metadata?.ref_by || friend.metadata?.ref === code) return 0;
    const inviter = await findByCode(code);
    if (!inviter || inviter.id === friend.id || inviter.metadata?.merged_into) return 0;
    const norm = v => String(v || '').trim().toLowerCase();
    // Inviting yourself (same email on a second browser or customer) does not count.
    if (norm(inviter.email) && norm(inviter.email) === norm(s.customer_details?.email || friend.email)) return 0;
    const n = parseInt(inviter.metadata?.ref_n || '0', 10) || 0;
    // Mark the friend first: if a later step fails, nobody is credited twice.
    await stripe('POST', '/customers/' + friend.id, {metadata: {ref_by: code}});
    const fw = await readWallet(friend.id);
    fw.coins += REF_FRIEND_COINS;
    await writeWallet(friend.id, fw);
    if (n >= REF_MAX) return REF_FRIEND_COINS;
    const iw = await readWallet(inviter.id);
    iw.coins += REF_COINS;
    await writeWallet(inviter.id, iw);
    await stripe('POST', '/customers/' + inviter.id, {metadata: {ref_n: String(n + 1)}});
    console.log('referral paid', {inviter: inviter.id, friend: friend.id, checkout: s.id});
    if (iw.email && mailConfigured()) {
      await sendMail({
        to: iw.email,
        subject: `Your friend joined Buckswood: +${REF_COINS} coins`,
        text: `Good news: a friend you invited just bought their first coins on Buckswood.\n\nWe added ${REF_COINS} free coins to your account (that is ${REF_COINS / EP_COINS} episodes). You now have ${iw.coins} coins.\n\nKeep watching: https://www.buckswood.art/account\n\nBuckswood Studios`
      }).catch(err => console.error('referral mail failed', err));
    }
    return REF_FRIEND_COINS;
  } catch (err) {
    console.error('referral failed', err);
    return 0;
  }
}
