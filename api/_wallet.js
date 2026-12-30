// Coins and paid episodes. Files starting with "_" are not routes.
// Episodes 1–FREE_EPS of every series are free (with ads). Later episodes cost
// EP_COINS coins once, or come with Premium. Keep these numbers in sync with
// assets/catalog.js and the iOS app.
//
// The wallet lives in the Stripe customer's metadata, so there is no database:
//   coins    balance
//   u0…u9    unlocked episode ids, comma lists (Stripe allows 500 characters per value)
//   ad       coins from ads: "<UTC day>:<ads that day>:<time of the last one>" (api/ad-reward.js)
//   cs       last credited Checkout Sessions, so a reload never credits a pack twice
//
// Paid episode files are NOT in this public repo. They live in Vercel Blob as
// episodes/<episode-id>.mp4 (BLOB_READ_WRITE_TOKEN comes with the Blob store);
// /api/play hands out the address only to viewers who may watch.
import {stripe} from './_lib.js';

export const FREE_EPS = 3;
export const EP_COINS = 30;
// Coins for watching a rewarded video ad (api/ad-reward.js). Six ads a day pay one episode.
// Keep in sync with assets/catalog.js.
export const AD_COINS = 5;
export const ADS_PER_DAY = 6;
export const PACKS = {
  c300: {coins: 300, cents: 299},
  c800: {coins: 800, cents: 699},    // +15% bonus
  c1950: {coins: 1950, cents: 1499}, // +30% bonus, "Best value"
  // Retired packs, still accepted from pages opened before the change.
  c550: {coins: 550, cents: 499},
  c1200: {coins: 1200, cents: 999}
};

const EPISODE = /^[a-z0-9]+(?:-[a-z0-9]+)*-(\d+)$/;
export function episodeNumber(id) {
  const m = EPISODE.exec(id || '');
  return m ? Number(m[1]) : 0;
}
export function isLocked(id) {
  return episodeNumber(id) > FREE_EPS;
}

// A customer whose wallet was moved into the buyer's profile (api/_profile.js) points to it
// with metadata.merged_into; the wallet is read from (and written to) that customer.
// w.id is the customer that really holds the wallet, w.email its address.
export async function readWallet(customer) {
  let c = await stripe('GET', '/customers/' + customer);
  for (let hop = 0; hop < 3 && /^cus_/.test(c.metadata?.merged_into || ''); hop++) {
    c = await stripe('GET', '/customers/' + c.metadata.merged_into);
  }
  const m = c.metadata || {};
  const unlocked = [];
  for (let i = 0; i < 10; i++) if (m['u' + i]) unlocked.push(...m['u' + i].split(','));
  return {id: c.id, deleted: Boolean(c.deleted), email: c.email || '', coins: parseInt(m.coins || '0', 10) || 0, unlocked, credited: m.cs ? m.cs.split(',') : [], ad: m.ad || ''};
}

export async function writeWallet(customer, w) {
  customer = w.id || customer;
  const chunks = [''];
  for (const id of w.unlocked) {
    const last = chunks.length - 1;
    if (!chunks[last]) chunks[last] = id;
    else if (chunks[last].length + 1 + id.length > 490) chunks.push(id);
    else chunks[last] += ',' + id;
  }
  if (chunks.length > 10) throw new Error('Wallet is full');
  const metadata = {coins: String(w.coins), cs: w.credited.slice(-6).join(',')};
  for (let i = 0; i < 10; i++) metadata['u' + i] = chunks[i] || ''; // '' removes the key
  if (w.ad) metadata.ad = w.ad;
  await stripe('POST', '/customers/' + customer, {metadata});
}

// Ads that already paid coins today, and when the last one did.
export function adsToday(w) {
  const [day, n, last] = String(w.ad || '').split(':');
  return {count: day === new Date().toISOString().slice(0, 10) ? Number(n) || 0 : 0, last: Number(last) || 0};
}
export function adsLeft(w) {
  return Math.max(0, ADS_PER_DAY - adsToday(w).count);
}
export function addAdReward(w, at) {
  w.ad = [new Date().toISOString().slice(0, 10), adsToday(w).count + 1, at].join(':');
  w.coins += AD_COINS;
}

export function publicWallet(w) {
  return {coins: w.coins, unlocked: w.unlocked, adsLeft: adsLeft(w)};
}

// Address of a paid episode, or null if it is not online yet. First the
// PAID_EPISODE_URLS environment variable (JSON {"<episode-id>": "https://…"},
// for files hosted elsewhere, e.g. the Higgsfield CDN), then Vercel Blob.
// Further variables named PAID_EPISODE_URLS_<anything> (same JSON format) are
// merged in name order, so new episodes can be added as a NEW variable without
// editing the existing one. A broken variable is skipped, not fatal.
function paidMap() {
  const names = Object.keys(process.env)
    .filter(n => n === 'PAID_EPISODE_URLS' || n.startsWith('PAID_EPISODE_URLS_'))
    .sort();
  const map = {};
  for (const n of names) {
    try {
      const v = JSON.parse(process.env[n] || '{}');
      if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(map, v);
    } catch { /* skip malformed variable */ }
  }
  return map;
}
export async function lockedUrl(id) {
  const mapped = paidMap()[id];
  if (typeof mapped === 'string' && /^https:\/\//.test(mapped)) return mapped;
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return null;
  const res = await fetch('https://blob.vercel-storage.com/?prefix=' + encodeURIComponent('episodes/' + id + '.mp4') + '&limit=1', {
    headers: {Authorization: 'Bearer ' + token}
  });
  if (!res.ok) throw new Error('Blob list failed: ' + res.status);
  const data = await res.json();
  return data.blobs && data.blobs[0] ? data.blobs[0].url : null;
}
