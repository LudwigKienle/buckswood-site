// Story Chat: the game layer after a season. Files starting with "_" are not routes.
//
// When a viewer can watch every episode of a series (Premium, or episodes 4–6 unlocked
// with coins), the story goes on as a chat with the characters: texts, photos and voice
// memos, and the viewer's answers decide where it goes, up to episode 30.
// Chapter STORY_FREE (episode 7) is free; every later chapter costs CHAPTER_COINS once,
// in order. Premium includes all of them.
//
// The scripts are NOT readable in this public repo: api/_stories/<series>.enc holds the
// chapter JSON encrypted with AES-256-GCM. The key is the Vercel env var STORY_KEY
// (base64, 32 bytes). Pack a script with: STORY_KEY=… node scripts/story-pack.mjs <file.json>
// The plain JSON stays outside the repo (project files: microdrama/story-chat/).
//
// Unlocked chapters live in the wallet's unlocked list as one entry per series,
// "<series>@s<n>" = chapters up to n are unlocked (chapters always unlock in order).
import crypto from 'node:crypto';
import fs from 'node:fs';

export const STORY_FIRST = 7;
export const STORY_LAST = 30;
export const STORY_FREE = 7;
export const CHAPTER_COINS = 10;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const cache = new Map();

export function storyKey() {
  const k = Buffer.from(process.env.STORY_KEY || '', 'base64');
  return k.length === 32 ? k : null;
}

export function hasStory(series) {
  return SLUG.test(series || '') && fs.existsSync(new URL('./_stories/' + series + '.enc', import.meta.url));
}

export function decrypt(blob, key) {
  const raw = Buffer.from(blob.trim(), 'base64');
  const iv = raw.subarray(0, 12), tag = raw.subarray(12, 28), body = raw.subarray(28);
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(body), d.final()]).toString('utf8'));
}

export function encrypt(obj, key) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
}

// The whole script of a series, or null when there is none (or no key).
export function loadStory(series) {
  if (!hasStory(series)) return null;
  const key = storyKey();
  if (!key) return null;
  if (!cache.has(series)) {
    const blob = fs.readFileSync(new URL('./_stories/' + series + '.enc', import.meta.url), 'utf8');
    cache.set(series, decrypt(blob, key));
  }
  return cache.get(series);
}

// The video episodes that open the chat: every paid episode of the season.
export function seasonEpisodes(story) {
  const n = story.season || 6, out = [];
  for (let i = 4; i <= n; i++) out.push(story.id + '-' + i);
  return out;
}

const ENTRY = /^(.+)@s(\d+)$/;
export function chaptersUnlocked(unlocked, series) {
  let best = 0;
  for (const id of unlocked || []) {
    const m = ENTRY.exec(id);
    if (m && m[1] === series) best = Math.max(best, Number(m[2]));
  }
  return best;
}
export function setChaptersUnlocked(unlocked, series, n) {
  const rest = (unlocked || []).filter(id => {const m = ENTRY.exec(id); return !(m && m[1] === series)});
  rest.push(series + '@s' + n);
  return rest;
}
