// POST /api/pitch {password} – the confidential part of the pitch deck at /pitch.
// The password is checked here, never in the browser. Only its SHA-256 is in the code;
// to change it, set env PITCH_PASSWORD (plain) in Vercel, which then replaces the hash.
// Revenue, payments and subscribers come live from Stripe (cached for 10 minutes).
import crypto from 'node:crypto';
import {stripe, json} from './_lib.js';
import {PRIVATE} from './_pitch-private.js';

const HASH = 'd4ba4de45baa346b3ce0fff9f97fa98719191735efa8886698d03c0630bcf04b';
const LAUNCH = Date.UTC(2026, 11, 13) / 1000; // Stripe live since 13 Dec 2026
const TTL = 10 * 60 * 1000;
let cache = null;

function sha(s) { return crypto.createHash('sha256').update(String(s)).digest(); }
function okPassword(pw) {
  if (typeof pw !== 'string' || !pw || pw.length > 200) return false;
  const want = process.env.PITCH_PASSWORD ? sha(process.env.PITCH_PASSWORD) : Buffer.from(HASH, 'hex');
  return crypto.timingSafeEqual(sha(pw.trim()), want);
}

async function all(path, params, max = 30) {
  const out = [];
  let after;
  for (let i = 0; i < max; i++) {
    const page = await stripe('GET', path, {...params, limit: 100, ...(after ? {starting_after: after} : {})});
    out.push(...page.data);
    if (!page.has_more || !page.data.length) break;
    after = page.data[page.data.length - 1].id;
  }
  return out;
}

async function live() {
  if (cache && Date.now() - cache.at < TTL) return cache.data;
  const [charges, subs] = await Promise.all([
    all('/charges', {created: {gte: LAUNCH}}),
    all('/subscriptions', {status: 'active'})
  ]);
  const gross = {}, refunded = {}, days = {}, customers = new Set();
  const weekAgo = Date.now() / 1000 - 7 * 86400;
  const week = {};
  let payments = 0;
  for (const c of charges) {
    if (c.status !== 'succeeded') continue;
    payments++;
    const cur = c.currency;
    gross[cur] = (gross[cur] || 0) + c.amount;
    refunded[cur] = (refunded[cur] || 0) + (c.amount_refunded || 0);
    if (c.created >= weekAgo) week[cur] = (week[cur] || 0) + c.amount;
    if (c.customer) customers.add(c.customer);
    const d = new Date(c.created * 1000).toISOString().slice(0, 10);
    days[d] = (days[d] || 0) + 1;
  }
  const plans = {month: 0, year: 0};
  for (const s of subs) {
    const iv = s.items?.data?.[0]?.price?.recurring?.interval;
    if (iv === 'year') plans.year++; else plans.month++;
  }
  const data = {
    live: true,
    at: new Date().toISOString(),
    since: '2026-12-13',
    payments,
    payingCustomers: customers.size,
    activeSubscriptions: subs.length,
    plans,
    gross, refunded, lastWeek: week,
    days: Object.entries(days).sort().map(([d, n]) => ({d, n}))
  };
  cache = {at: Date.now(), data};
  return data;
}

export async function POST(request) {
  let body = {};
  try { body = await request.json(); } catch {}
  if (!okPassword(body.password)) {
    await new Promise(r => setTimeout(r, 600)); // slows down guessing
    return json({error: 'Wrong password'}, 401);
  }
  let stats;
  try { stats = await live(); }
  catch (err) { console.error('pitch stats', err); stats = {live: false, ...PRIVATE.fallback}; }
  return json({...PRIVATE, fallback: undefined, stats});
}
