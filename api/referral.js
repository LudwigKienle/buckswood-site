// GET /api/referral – this browser's invite link and how many friends already paid.
import {configured, readSession, json, fail, SITE} from './_lib.js';
import {codeFor, REF_COINS, REF_FRIEND_COINS} from './_referral.js';

export async function GET(request) {
  if (!configured()) return json({error: 'Not available yet.'}, 503);
  const session = readSession(request);
  if (!session || !session.c) return json({member: false, coins: REF_COINS, friendCoins: REF_FRIEND_COINS});
  try {
    const {code, friends} = await codeFor(session.c);
    return json({member: true, code, link: SITE + '/?ref=' + code, friends, coins: REF_COINS, friendCoins: REF_FRIEND_COINS});
  } catch (err) {
    return fail(err);
  }
}
