// GET /api/elat-stats?from=2026-12-20&to=2026-12-26[&unlocks=1] – daily sales totals and sales per
// series for the ELAT intranet (elat-intranet, api/_analytics.js), so it needs no Stripe key of its own.
//
// Access: only the production deployment of the Vercel project elat-intranet. It sends the OIDC token
// Vercel issues to it (Authorization: Bearer …); the signature is checked against Vercel's public keys.
// There is no shared secret to store or leak.
//
// The answer holds sums only: no names, emails, customer or payment IDs. Amounts are euros, days are
// Berlin days. Money is booked on the day of the payment or refund, checkouts on the day they were opened.
//   days     [{day, gross, fees, refunds, payments, started, completed, subs_new, oneoff}]
//   subs     {active, cancelling}                        (only when "to" is today)
//   series   [{day, slug, started, completed, payments, gross, fees, refunds, subs, subs_gross, eps}]
//            slug "" = the checkout does not say where it was started; eps = paid coin checkouts per episode
//   countries [{day, country, started, completed, subs_new, payments, gross, refunds,
//             local: {usd: {payments, gross, refunds}}}]   gross and refunds in euros, local = what the
//            buyer saw in their own currency. country = billing country, "" = unknown. Checkouts that were
//            never paid have no billing country: they count for the country they were started from
//            (metadata.land, set since 31 Dec 2026).
//   unlocks  {"<slug>": {"4": 120, "5": 95}}             (with unlocks=1) viewers who own the episode, ever
import {stripe, json} from './_lib.js';
import {verifyVercelToken} from './_oidc.js';

const MAX_DAYS = 31;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const FALLBACK_USD = 0.9365; // only if a day has dollar bookings and no exchange rate at all
const PAY = new Set(['charge', 'payment']);
const BACK = new Set(['refund', 'payment_refund', 'payment_failure_refund', 'adjustment']);

const berlin = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Berlin'});
export const berlinDay = sec => berlin.format(new Date(sec * 1000));
export const addDays = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
export function berlinMidnight(day) { // epoch seconds
  const utc = Date.parse(day + 'T00:00:00Z') / 1000;
  return [2, 1].map(h => utc - h * 3600).find(t => berlinDay(t) === day && berlinDay(t - 1) !== day);
}

async function all(path, params) {
  const out = [];
  let after;
  for (let i = 0; i < 200; i++) {
    const page = await stripe('GET', path, {...params, limit: 100, ...(after ? {starting_after: after} : {})});
    out.push(...page.data);
    if (!page.has_more || !page.data.length) return out;
    after = page.data[page.data.length - 1].id;
  }
  throw new Error('Too many Stripe objects for one request');
}
async function pool(list, n, fn) {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({length: Math.min(n, list.length)}, async () => {
    while (i < list.length) { const k = i++; out[k] = await fn(list[k]); }
  }));
  return out;
}

// Where a checkout was started: /watch#<series>-<episode>, /story?s=<series>, or metadata.ep (Premium).
export function origin(s) {
  const back = String(s.cancel_url || '');
  const m = /^([a-z0-9-]+?)-(\d+)$/.exec(s.metadata?.ep || (/\/watch#([a-z0-9-]+)$/.exec(back) || [])[1] || '');
  if (m) return {slug: m[1], ep: m[2]};
  const story = /\/story\?s=([a-z0-9-]+)$/.exec(back);
  return story ? {slug: story[1], ep: ''} : {slug: '', ep: ''};
}

const land = c => (/^[A-Z]{2}$/.test(String(c || '').toUpperCase()) ? String(c).toUpperCase() : '');
export const sessionCountry = s => land(s?.customer_details?.address?.country) || land(s?.metadata?.land);
const chargeCountry = c => land(c?.billing_details?.address?.country);
const cardCountry = c => land(c?.payment_method_details?.card?.country);
// Stripe amounts come in the smallest unit; these currencies have none, or three decimals.
const NO_DECIMALS = new Set('bif clp djf gnf jpy kmf krw mga pyg rwf vnd vuv xaf xof xpf'.split(' '));
const THREE_DECIMALS = new Set('bhd jod kwd omr tnd'.split(' '));
const units = (amount, cur) => amount / (NO_DECIMALS.has(cur) ? 1 : THREE_DECIMALS.has(cur) ? 1000 : 100);
// What the buyer paid or got back in their own currency (Adaptive Pricing), else the amount of the object itself.
function localAmount(o) {
  const p = o.presentment_details, cur = String(p?.presentment_currency || o.currency || '').toLowerCase();
  return cur ? {cur, amount: units(p?.presentment_currency ? p.presentment_amount : o.amount || 0, cur)} : null;
}

// Pure calculation, so it can be tested without Stripe. sessions may start a day before `from`:
// a checkout opened before midnight can be paid after it.
// charges: payment by charge ID, for refunds and disputes, which do not carry the country themselves.
export function aggregate({from, to, transactions, sessions, charges = new Map()}) {
  const days = new Map(), rows = new Map(), byPi = new Map(), markets = new Map(), piCountry = new Map();
  for (let d = from; d <= to; d = addDays(d, 1)) {
    days.set(d, {day: d, gross: 0, fees: 0, refunds: 0, payments: 0, started: 0, completed: 0, subs_new: 0, oneoff: 0});
  }
  const row = (day, slug) => {
    const k = day + '|' + slug;
    if (!rows.has(k)) rows.set(k, {day, slug, started: 0, completed: 0, payments: 0, gross: 0, fees: 0, refunds: 0, subs: 0, subs_gross: 0, eps: {}});
    return rows.get(k);
  };
  const market = (day, country) => {
    const k = day + '|' + country;
    if (!markets.has(k)) markets.set(k, {day, country, started: 0, completed: 0, subs_new: 0, payments: 0, gross: 0, refunds: 0, local: {}});
    return markets.get(k);
  };
  const addLocal = (m, o, key, sign = 1) => {
    const l = localAmount(o);
    if (!l) return;
    const x = m.local[l.cur] = m.local[l.cur] || {payments: 0, gross: 0, refunds: 0};
    x[key] = Math.round((x[key] + sign * l.amount) * 1000) / 1000;
    if (key === 'gross') x.payments++;
  };
  for (const s of sessions) {
    const o = origin(s), pi = s.payment_intent?.id || s.payment_intent;
    if (s.mode === 'payment' && pi) byPi.set(pi, o);
    if (pi) piCountry.set(pi, sessionCountry(s));
    const day = berlinDay(s.created), t = days.get(day);
    if (!t) continue;
    const done = s.status === 'complete', mk = market(day, sessionCountry(s));
    mk.started++;
    if (done) mk.completed++;
    if (done && s.mode === 'subscription') mk.subs_new++;
    t.started++;
    if (done) t.completed++;
    if (s.mode === 'payment') {
      if (done) t.oneoff++;
      const r = row(day, o.slug);
      r.started++;
      if (done) { r.completed++; if (o.ep) r.eps[o.ep] = (r.eps[o.ep] || 0) + 1; }
    } else if (s.mode === 'subscription' && done) {
      t.subs_new++;
      const r = row(day, o.slug);
      r.subs++;
      if (s.currency === 'eur') r.subs_gross += s.amount_total || 0; // Premium is priced in euros
    }
  }
  // Stripe settled some payments in dollars (23 Dec 2026): use that day's own rate.
  const rates = new Map();
  for (const t of transactions) {
    if (t.currency === 'eur' && t.exchange_rate && t.source?.currency === 'usd') rates.set(berlinDay(t.created), t.exchange_rate);
  }
  const anyRate = [...rates.values()][0] || FALLBACK_USD;
  for (const t of transactions) {
    const day = berlinDay(t.created), sum = days.get(day);
    if (!sum) continue;
    if (t.currency !== 'eur' && t.currency !== 'usd') throw new Error('Unexpected settlement currency ' + t.currency);
    const rate = t.currency === 'usd' ? rates.get(day) || anyRate : 1;
    const amount = t.amount * rate, fee = (t.fee || 0) * rate;
    const src = t.source && typeof t.source === 'object' ? t.source : {};
    const pi = src.payment_intent?.id || src.payment_intent, o = byPi.get(pi);
    const charge = PAY.has(t.type) ? src : charges.get(src.charge?.id || src.charge);
    const mk = () => market(day, chargeCountry(charge) || piCountry.get(pi) || cardCountry(charge) || '');
    if (PAY.has(t.type)) {
      sum.gross += amount; sum.fees += fee; sum.payments++;
      const m = mk();
      m.gross += amount; m.payments++;
      addLocal(m, src, 'gross');
      if (o) { const r = row(day, o.slug); r.gross += amount; r.fees += fee; r.payments++; }
    } else if (BACK.has(t.type)) {
      sum.refunds -= amount; sum.fees += fee;
      const m = mk();
      m.refunds -= amount;
      addLocal(m, src, 'refunds', amount > 0 ? -1 : 1); // a failed refund or won dispute gives the money back
      if (o) { const r = row(day, o.slug); r.refunds -= amount; r.fees += fee; }
    } else if (t.type === 'stripe_fee') sum.fees -= amount;
  }
  const eur = o => { for (const k of ['gross', 'fees', 'refunds', 'subs_gross']) if (k in o) o[k] = Math.round(o[k]) / 100; return o; };
  return {
    days: [...days.values()].map(eur),
    series: [...rows.values()].map(eur).sort((a, b) => a.day.localeCompare(b.day) || a.slug.localeCompare(b.slug)),
    countries: [...markets.values()].map(eur).sort((a, b) => a.day.localeCompare(b.day) || a.country.localeCompare(b.country))
  };
}

export function countUnlocks(customers) {
  const out = {};
  for (const c of customers) {
    const m = c.metadata || {};
    if (m.merged_into) continue; // the wallet moved to another customer, which is counted instead
    const ids = new Set();
    for (let i = 0; i < 10; i++) if (m['u' + i]) m['u' + i].split(',').forEach(id => ids.add(id));
    for (const id of ids) {
      const e = /^([a-z0-9-]+?)-(\d+)$/.exec(id);
      if (e) { const s = out[e[1]] = out[e[1]] || {}; s[e[2]] = (s[e[2]] || 0) + 1; }
    }
  }
  return out;
}

async function load(from, to, withUnlocks) {
  const today = berlinDay(Date.now() / 1000), list = [];
  for (let d = addDays(from, -1); d <= to; d = addDays(d, 1)) list.push(d);
  const parts = await pool(list, 5, async day => {
    const created = {gte: berlinMidnight(day), lt: berlinMidnight(addDays(day, 1))};
    const [transactions, sessions] = await Promise.all([
      day < from ? [] : all('/balance_transactions', {created, expand: ['data.source']}),
      all('/checkout/sessions', {created})
    ]);
    return {transactions, sessions};
  });
  const transactions = parts.flatMap(p => p.transactions), sessions = parts.flatMap(p => p.sessions);
  // A refund usually belongs to an older checkout: ask for it by its payment.
  const known = new Set(sessions.map(s => s.payment_intent?.id || s.payment_intent).filter(Boolean));
  const older = [...new Set(transactions.filter(t => BACK.has(t.type)).map(t => t.source?.payment_intent?.id || t.source?.payment_intent))].filter(pi => pi && !known.has(pi));
  const extra = (await pool(older, 5, pi => stripe('GET', '/checkout/sessions', {payment_intent: pi, limit: 1}))).flatMap(p => p.data);
  // Refunds and disputes only name the charge; its billing country is what we need.
  const backIds = [...new Set(transactions.filter(t => BACK.has(t.type)).map(t => t.source?.charge?.id || t.source?.charge))].filter(Boolean);
  const charges = new Map((await pool(backIds, 5, id => stripe('GET', '/charges/' + id).catch(() => null))).filter(Boolean).map(c => [c.id, c]));
  const [subs, customers] = await Promise.all([
    to === today ? all('/subscriptions', {status: 'active'}) : null,
    withUnlocks ? all('/customers', {}) : null
  ]);
  return {
    at: new Date().toISOString(), from, to, currency: 'EUR',
    ...aggregate({from, to, transactions, sessions: sessions.concat(extra), charges}),
    ...(subs ? {subs: {active: subs.length, cancelling: subs.filter(s => s.cancel_at_period_end || s.cancel_at).length}} : {}),
    ...(customers ? {unlocks: countUnlocks(customers)} : {})
  };
}

export async function GET(request) {
  const token = (/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(request.headers.get('authorization') || '') || [])[1];
  try {
    if (!token || !await verifyVercelToken(token)) return json({error: 'Not allowed'}, 401);
  } catch (err) {
    console.error('elat-stats: token check failed', err.message);
    return json({error: 'Token check failed'}, 503);
  }
  const q = new URL(request.url).searchParams, today = berlinDay(Date.now() / 1000);
  const from = q.get('from') || '', to = q.get('to') || '';
  const valid = d => DAY.test(d) && !Number.isNaN(Date.parse(d + 'T12:00:00Z')) && addDays(d, 0) === d;
  if (!valid(from) || !valid(to) || from > to || to > today || addDays(from, MAX_DAYS - 1) < to) {
    return json({error: `from and to: YYYY-MM-DD, at most ${MAX_DAYS} days, not in the future`}, 400);
  }
  try {
    return json(await load(from, to, q.get('unlocks') === '1'));
  } catch (err) {
    console.error('elat-stats failed', err);
    return json({error: 'Stripe did not answer'}, 502);
  }
}
