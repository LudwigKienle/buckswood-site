// GET /api/play?ep=<episode-id> – where to stream an episode.
// Free episodes are static files. Paid ones come from Vercel Blob and only for
// Premium members, viewers who unlocked them with coins, or the iOS app
// (which sells them through Apple and sends the APP_PLAY_KEY header).
import crypto from 'node:crypto';
import {readSession, json, fail} from './_lib.js';
import {isLocked, episodeNumber, readWallet, lockedUrl} from './_wallet.js';

function fromApp(request) {
  const key = process.env.APP_PLAY_KEY, sent = request.headers.get('x-bw-app') || '';
  return Boolean(key) && sent.length === key.length && crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(key));
}

export async function GET(request) {
  const ep = new URL(request.url).searchParams.get('ep') || '';
  if (!episodeNumber(ep)) return json({error: 'Unknown episode.'}, 400);
  if (!isLocked(ep)) return json({url: '/media/episodes/' + ep + '.mp4'});
  try {
    let allowed = fromApp(request);
    if (!allowed) {
      const session = readSession(request);
      if (session) allowed = session.ok || (Boolean(session.c) && (await readWallet(session.c)).unlocked.includes(ep));
    }
    if (!allowed) return json({error: 'This episode is locked.', locked: true}, 402);
    const url = await lockedUrl(ep);
    return url ? json({url}) : json({error: 'This episode is not online yet.'}, 404);
  } catch (err) {
    return fail(err);
  }
}
