// Story Chat (see api/_story.js).
// GET  /api/story?s=<series>      what this viewer may read: cast, chapter list, open chapters
// POST /api/story {s, ch}         spend CHAPTER_COINS on the next chapter (Premium pays nothing)
// POST /api/story {s, ev, ch}     count one funnel step (see _storystats.js)
// GET  /api/story?s=<series>&stats=1   the funnel counts
import {readSession, json, fail} from './_lib.js';
import {readWallet, writeWallet} from './_wallet.js';
import {countStep, stepStats, validStep} from './_storystats.js';
import {loadStory, hasStory, storyKey, seasonEpisodes, chaptersUnlocked, setChaptersUnlocked, STORY_FIRST, STORY_LAST, STORY_FREE, CHAPTER_COINS} from './_story.js';

// Who is asking: Premium, the coin wallet, and whether the whole season is open to them.
async function viewer(request, story) {
  const session = readSession(request);
  const v = {premium: false, coins: 0, unlocked: [], customer: null, wallet: null};
  if (session) {
    v.premium = Boolean(session.ok);
    if (session.c) {
      v.wallet = await readWallet(session.c);
      v.customer = session.c;
      v.coins = v.wallet.coins;
      v.unlocked = v.wallet.unlocked;
    }
  }
  v.season = v.premium || seasonEpisodes(story).every(id => v.unlocked.includes(id));
  return v;
}

function answer(story, v) {
  const written = story.chapters.map(c => c.n);
  const lastWritten = written.length ? Math.max(...written) : STORY_FIRST - 1;
  let upto = 0;
  if (v.season) upto = v.premium ? lastWritten : Math.max(STORY_FREE, chaptersUnlocked(v.unlocked, story.id));
  const chapters = [];
  for (let n = STORY_FIRST; n <= Math.max(STORY_LAST, lastWritten); n++) {
    const c = story.chapters.find(x => x.n === n);
    chapters.push({n, title: c ? c.title : '', soon: !c, open: Boolean(c) && n <= upto, free: n === STORY_FREE});
  }
  return {
    id: story.id, title: story.title, intro: story.intro, you: story.you, cast: story.cast, cover: story.cover,
    first: STORY_FIRST, last: STORY_LAST, free: STORY_FREE, price: CHAPTER_COINS,
    season: v.season, premium: v.premium, coins: v.coins, unlocked: v.unlocked, upto,
    chapters,
    content: story.chapters.filter(c => c.n <= upto)
  };
}

function find(s) {
  if (!hasStory(s)) return {error: json({error: 'This series has no story chat yet.'}, 404)};
  if (!storyKey()) return {error: json({error: 'The story chat opens soon.'}, 503)};
  return {story: loadStory(s)};
}

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  if (q.get('stats')) {
    const s = q.get('s') || '';
    if (!hasStory(s)) return json({error: 'This series has no story chat yet.'}, 404);
    try { return json({series: s, ...(await stepStats(s))}); } catch (err) { console.error(err); return json({error: 'Stats are not available right now.'}, 502); }
  }
  const {story, error} = find(q.get('s') || '');
  if (error) return error;
  try {
    return json(answer(story, await viewer(request, story)));
  } catch (err) {
    return fail(err);
  }
}

export async function POST(request) {
  const {s, ch, ev} = await request.json().catch(() => ({}));
  if (ev !== undefined) {
    if (typeof s !== 'string' || !hasStory(s) || !validStep(ev, ch) || ev === 'unlocked') return new Response(null, {status: 400});
    await countStep(s, ev, ch).catch(err => console.error(err));
    return new Response(null, {status: 204});
  }
  const {story, error} = find(s || '');
  if (error) return error;
  try {
    const v = await viewer(request, story);
    if (!v.season) return json({error: 'Unlock all episodes of the season first.', ...answer(story, v)}, 402);
    if (v.premium) return json({ok: true, ...answer(story, v)});
    const have = Math.max(STORY_FREE, chaptersUnlocked(v.unlocked, story.id));
    const n = Number(ch);
    if (n <= have) return json({ok: true, ...answer(story, v)});
    if (n !== have + 1) return json({error: 'Play the chapters in order.', ...answer(story, v)}, 409);
    if (!story.chapters.some(c => c.n === n)) return json({error: 'This chapter is not out yet.', ...answer(story, v)}, 404);
    if (!v.wallet || v.coins < CHAPTER_COINS) return json({error: 'Not enough coins.', need: CHAPTER_COINS, ...answer(story, v)}, 402);
    v.wallet.coins -= CHAPTER_COINS;
    v.wallet.unlocked = setChaptersUnlocked(v.wallet.unlocked, story.id, n);
    await writeWallet(v.customer, v.wallet);
    await countStep(story.id, 'unlocked', n).catch(err => console.error(err));
    v.coins = v.wallet.coins;
    v.unlocked = v.wallet.unlocked;
    return json({ok: true, ...answer(story, v)});
  } catch (err) {
    return fail(err);
  }
}
