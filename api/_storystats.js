// Story Chat funnel: where viewers drop off between the finale and the first paid chat episode.
// Every step is counted once per browser (the page keeps a flag in localStorage, see BW.storyStep
// in assets/catalog.js), with no cookie, no IP and nothing about the person: just series, step,
// chapter and day.
//
// Each count is one small file in the Vercel Blob store (stats/story/<series>/<step>/<day>-<random>),
// so two viewers at the same moment never overwrite each other. Without a Blob store the count
// still goes to the function log as a line starting with "story-step".
// GET /api/story?s=<series>&stats=1 adds them up (cached for 5 minutes).
const API = 'https://vercel.com/api/blob';
const VERSION = '13';
const PREFIX = 'stats/story/';
const TTL = 5 * 60 * 1000;
const cache = new Map();

// The steps, in funnel order. The page may only send these.
export const STEPS = [
  'offer',        // watch page: the "story goes on as a chat" card after the finale appeared
  'offer_click',  // … and was clicked
  'card_click',   // watch page: the Story Chat card under the episodes was clicked
  'gate',         // story page opened without the whole season (sees "unlock episodes 4–6")
  'open',         // story page opened with the season unlocked
  'start',        // entered a name, the chat starts
  'ch_start',     // a chapter began playing (ch = chapter)
  'ch_end',       // reached the end card of a chapter (ch)
  'unlock_click', // clicked "Unlock for 10 coins" (ch)
  'unlocked',     // a paid chapter was unlocked (counted by the server, ch)
  'no_coins',     // saw the end card without enough coins (ch)
  'coins_open',   // opened the coin packs from the chat
  'pack_click'    // clicked a coin pack there
];

export function validStep(ev, ch) {
  if (!STEPS.includes(ev)) return false;
  return ch === undefined || ch === null || (Number.isInteger(ch) && ch >= 1 && ch <= 60);
}

function token() { return process.env.BLOB_READ_WRITE_TOKEN || ''; }
function day() { return new Date().toISOString().slice(0, 10).replace(/-/g, ''); }

export async function countStep(series, ev, ch) {
  const name = ch ? ev + '.' + ch : ev;
  console.log('story-step', series, name);
  const t = token();
  if (!t) return false;
  const pathname = PREFIX + series + '/' + name + '/' + day() + '-' + Math.random().toString(36).slice(2, 10);
  // The store may be private or public; try private first (nothing in it is meant to be read by URL).
  for (const access of ['private', 'public']) {
    const res = await fetch(API + '/?' + new URLSearchParams({pathname}), {
      method: 'PUT',
      headers: {
        authorization: 'Bearer ' + t, 'x-api-version': VERSION, 'x-vercel-blob-access': access,
        'x-add-random-suffix': '0', 'x-content-type': 'text/plain'
      },
      body: '1'
    }).catch(err => ({ok: false, status: 0, text: async () => String(err)}));
    if (res.ok) return true;
    const why = await res.text().catch(() => '');
    if (access === 'public') console.error('story-step: blob write failed', res.status, why.slice(0, 200));
  }
  return false;
}

async function list(prefix) {
  const t = token();
  const out = [];
  let cursor;
  for (let i = 0; i < 50; i++) {
    const q = new URLSearchParams({prefix, limit: '1000'});
    if (cursor) q.set('cursor', cursor);
    const res = await fetch(API + '/?' + q, {headers: {authorization: 'Bearer ' + t, 'x-api-version': VERSION}});
    if (!res.ok) throw new Error('Blob list failed: ' + res.status);
    const data = await res.json();
    out.push(...(data.blobs || []).map(b => b.pathname));
    if (!data.hasMore || !data.cursor) break;
    cursor = data.cursor;
  }
  return out;
}

// {steps: {offer: 12, 'ch_end.7': 4, …}, days: {'20261224': {offer: 3, …}}}
export async function stepStats(series) {
  const hit = cache.get(series);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  if (!token()) return {steps: {}, days: {}, note: 'No Blob store: counts are only in the function log (story-step).'};
  const steps = {}, days = {};
  for (const p of await list(PREFIX + series + '/')) {
    const [, , , name, file] = p.split('/');
    if (!name || !file) continue;
    const d = file.slice(0, 8);
    steps[name] = (steps[name] || 0) + 1;
    (days[d] = days[d] || {})[name] = (days[d][name] || 0) + 1;
  }
  const data = {steps, days, since: '2026-12-24'};
  cache.set(series, {at: Date.now(), data});
  return data;
}
