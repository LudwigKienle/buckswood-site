// POST /api/unlock {ep} – spends EP_COINS coins on a paid episode (Premium members pay nothing).
import {configured, readSession, json, fail} from './_lib.js';
import {EP_COINS, isLocked, episodeNumber, readWallet, writeWallet, publicWallet, lockedUrl} from './_wallet.js';

export async function POST(request) {
  if (!configured()) return json({error: 'Coins are not on sale yet.'}, 503);
  const {ep} = await request.json().catch(() => ({}));
  if (!episodeNumber(ep)) return json({error: 'Unknown episode.'}, 400);
  if (!isLocked(ep)) return json({ok: true});
  const session = readSession(request);
  if (!session) return json({error: 'Not enough coins.', coins: 0, unlocked: [], need: EP_COINS}, 402);
  if (session.ok) return json({ok: true, premium: true});
  if (!session.c) return json({error: 'Not enough coins.', coins: 0, unlocked: [], need: EP_COINS}, 402);
  try {
    const w = await readWallet(session.c);
    if (w.unlocked.includes(ep)) return json({ok: true, ...publicWallet(w)});
    // Never take coins for an episode whose video is not online yet.
    if (!(await lockedUrl(ep))) return json({error: 'This episode is not online yet.', ...publicWallet(w)}, 404);
    if (w.coins < EP_COINS) return json({error: 'Not enough coins.', need: EP_COINS, ...publicWallet(w)}, 402);
    w.coins -= EP_COINS;
    w.unlocked.push(ep);
    await writeWallet(session.c, w);
    return json({ok: true, ...publicWallet(w)});
  } catch (err) {
    return fail(err);
  }
}
