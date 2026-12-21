// Story Chat (see api/_story.js).
// GET  /api/story?s=<series>      what this viewer may read: cast, chapter list, open chapters
// POST /api/story {s, ch}         spend CHAPTER_COINS on the next chapter (Premium pays nothing)
import {readSession, json, fail} from './_lib.js';
import {readWallet, writeWallet} from './_wallet.js';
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
  const {story, error} = find(new URL(request.url).searchParams.get('s') || '');
  if (error) return error;
  try {
    return json(answer(story, await viewer(request, story)));
  } catch (err) {
    return fail(err);
  }
}

export async function POST(request) {
  const {s, ch} = await request.json().catch(() => ({}));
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
    v.coins = v.wallet.coins;
    v.unlocked = v.wallet.unlocked;
    return json({ok: true, ...answer(story, v)});
  } catch (err) {
    return fail(err);
  }
}
