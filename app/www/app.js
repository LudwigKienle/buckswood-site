// Buckswood app. Plain JS, no build step: Capacitor's native bridge provides the plugins
// as window.Capacitor.Plugins and (CapacitorHttp) routes fetch() through native code,
// so requests to buckswood.art need no CORS.
//
// Store rules this file follows (see ../README.md):
// - iOS: Premium is sold only through Apple in-app purchase (StoreKit 2, plugin
//   @capgo/native-purchases). The signed transaction goes to /api/apple, which answers
//   with a session token. "Restore purchases" and the subscription terms are shown.
// - Android: Premium is sold only through Google Play Billing (same plugin). The purchase
//   token goes to /api/google, which checks it with Google Play and answers with a token.
// - Coins are sold in the app the same way (consumable products). /api/app-coins checks the
//   purchase and puts the coins into the same wallet as packs from buckswood.art. Buying
//   works without an account; an email keeps the coins and brings them to other devices.
// - The browser preview sells nothing: no prices, no buy buttons, no links to buy.
//   Members from buckswood.art can always sign in.
// - No ads and no tracking in this version.

const SITE = 'https://www.buckswood.art';
const P = (window.Capacitor && window.Capacitor.Plugins) || {};
const native = Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const PLATFORM = native && window.Capacitor.getPlatform ? window.Capacitor.getPlatform() : 'web';
const ANDROID = PLATFORM === 'android';
const IAP = (PLATFORM === 'ios' || ANDROID) && Boolean(P.NativePurchases);
const PRODUCT = 'art.buckswood.premium.monthly';
// Google Play base plans of the Premium subscription. iOS sells the monthly plan only.
const PLANS = [{id: 'monthly', per: 'month', label: 'Monthly'}, {id: 'yearly', per: 'year', label: 'Yearly'}];
// Coin packs, keep in sync with api/_appcoins.js. An episode costs EP_COINS (api/_wallet.js).
const COIN_PACKS = [{id: 'art.buckswood.coins.300', coins: 300}, {id: 'art.buckswood.coins.800', coins: 800}, {id: 'art.buckswood.coins.1950', coins: 1950}];
const EP_COINS = 30;
const STORE = ANDROID ? 'Google Play' : 'the App Store';
const ACCOUNT = ANDROID ? 'Google account' : 'Apple ID';
const SUPPORT_MAIL = 'support@buckswood.art';
const EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

// ---------- small helpers ----------
const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const abs = u => /^https?:/.test(u || '') ? u : SITE + (u || '');
const icon = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  help: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>'
};
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400);
}

// Storage: Preferences on the phone (survives app updates), localStorage in a browser.
const store = {
  async get(k) {
    if (P.Preferences) { const {value} = await P.Preferences.get({key: k}); return value; }
    return localStorage.getItem(k);
  },
  async set(k, v) {
    if (v == null) return P.Preferences ? P.Preferences.remove({key: k}) : localStorage.removeItem(k);
    return P.Preferences ? P.Preferences.set({key: k, value: v}) : localStorage.setItem(k, v);
  }
};

// ---------- state ----------
const state = {
  catalog: null,       // {freeEpisodes, series:[…]}
  token: null,         // signed session from /api/app-login or, for a guest wallet, /api/app-coins
  guest: false,        // the token is a coin wallet without an email
  coins: 0,
  email: null,
  premium: false,
  unlocked: [],
  progress: {},        // episode id → seconds watched
  last: null,          // {series, ep} last watched
  apple: {token: null, premium: false} // Premium bought in the app (Apple or Google Play)
};
let products = {};      // store products by plan id (price in the viewer's currency)
let coinProducts = {};  // store products of the coin packs; empty = coins are not offered

async function api(path, opts = {}) {
  // Wallet and sign-in calls pass token: state.token, everything else uses the best session.
  const token = 'token' in opts ? opts.token : authToken();
  const headers = {'Accept': 'application/json', ...(opts.body ? {'Content-Type': 'application/json'} : {}), ...(token ? {Authorization: 'Bearer ' + token} : {})};
  const res = await fetch(SITE + path, {method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined});
  let data = {};
  try { data = await res.json(); } catch {}
  return {ok: res.ok, status: res.status, data};
}

// Apple Premium wins while it is active; otherwise the website membership (if signed in).
const signedIn = () => Boolean(state.token) && !state.guest;
function authToken() { return (state.apple.premium && state.apple.token) || state.token || state.apple.token; }

async function loadCatalog() {
  // Live catalog first (new episodes show up without an app update), then the last
  // good copy, then the one bundled with the app.
  try {
    const res = await fetch(SITE + '/catalog.json', {headers: {Accept: 'application/json'}});
    if (res.ok) { const c = await res.json(); if (c && c.series) { store.set('catalog', JSON.stringify(c)); return c; } }
  } catch {}
  try { const c = JSON.parse(await store.get('catalog')); if (c && c.series) return c; } catch {}
  return (await fetch('catalog.json')).json();
}

async function refreshMember() {
  if (!state.token) { state.premium = state.apple.premium; state.unlocked = []; state.coins = 0; paintMe(); return; }
  const saved = state.apple.premium;
  try {
    const {ok, status, data} = await api('/api/me', {token: state.token});
    if (!ok) return;
    if (data.token) { state.token = data.token; store.set('token', data.token); }
    if (status === 200 && data.member === undefined && !data.premium) {
      // The server no longer knows this session (e.g. it was signed out everywhere).
      state.token = null; store.set('token', null);
    }
    // No email field at all means that the wallet could not be read: keep what we had.
    if (typeof data.email === 'string') { state.guest = !data.email; store.set('guest', state.guest ? '1' : null); state.coins = data.coins || 0; state.unlocked = data.unlocked || []; }
    state.premium = Boolean(data.premium) || saved;
  } catch { /* offline: keep what we had */ }
  paintMe();
}

// ---------- in-app purchase ----------
async function loadProduct() {
  if (!IAP) return;
  try {
    const {products: list} = await P.NativePurchases.getProducts({productIdentifiers: [PRODUCT], productType: 'subs'});
    products = {};
    // Android lists one entry per base plan (identifier = base plan id); iOS one product.
    for (const p of list || []) products[ANDROID ? p.identifier : 'monthly'] = p;
  } catch { products = {}; }
  try {
    const {products: list} = await P.NativePurchases.getProducts({productIdentifiers: COIN_PACKS.map(p => p.id), productType: 'inapp'});
    coinProducts = {};
    for (const p of list || []) coinProducts[p.identifier] = p;
  } catch { coinProducts = {}; }
}
// iOS sends the signed StoreKit transaction, Android the Google Play purchase token.
async function sendApple(proof) {
  const body = ANDROID ? {purchaseToken: proof, productId: PRODUCT} : {jws: proof};
  // Signed in with an email too? Then the server links the Play subscription to that
  // profile, so Premium also works on buckswood.art.
  const auth = ANDROID && signedIn() ? {Authorization: 'Bearer ' + state.token} : {};
  const res = await fetch(SITE + (ANDROID ? '/api/google' : '/api/apple'), {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json', ...auth}, body: JSON.stringify(body)});
  const d = await res.json().catch(() => ({}));
  if (res.ok && d.token) { state.apple = {token: d.token, premium: Boolean(d.premium), proof: ANDROID && d.premium ? proof : null}; await store.set('appleToken', d.token); await store.set('applePremium', d.premium ? '1' : null); }
  return d;
}
const proofOf = t => t && (ANDROID ? t.purchaseToken : t.jwsRepresentation);
// The newest Premium purchase of this Apple ID / Google account, checked by our server.
// Runs on every start.
async function refreshApple() {
  if (!IAP) return;
  try {
    const {purchases} = await P.NativePurchases.getPurchases(ANDROID ? {productType: 'subs'} : {onlyCurrentEntitlements: true});
    const t = (purchases || []).filter(p => p.productIdentifier === PRODUCT && proofOf(p) && (!ANDROID || p.purchaseState === 'PURCHASED' || p.purchaseState === '1')).pop();
    if (!t) { state.apple.premium = false; await store.set('applePremium', null); return; }
    await sendApple(proofOf(t));
    // Google refunds a purchase nobody acknowledged within three days.
    if (ANDROID && t.isAcknowledged === false) await P.NativePurchases.acknowledgePurchase({purchaseToken: t.purchaseToken}).catch(() => {});
  } catch { /* offline: keep what we had */ }
}
async function buyPremium(btn) {
  const plan = (btn && btn.dataset.plan) || 'monthly';
  if (!products[plan]) { await loadProduct(); if (!products[plan]) { toast(`${STORE[0].toUpperCase() + STORE.slice(1)} is not reachable right now.`); return; } }
  if (btn) { btn.disabled = true; btn.textContent = `Opening ${STORE}…`; }
  try {
    const r = await P.NativePurchases.purchaseProduct({productIdentifier: PRODUCT, productType: 'subs', quantity: 1, ...(ANDROID ? {planIdentifier: plan} : {})});
    if (proofOf(r)) await sendApple(proofOf(r)); else await refreshApple();
    await settleCoins();
    await refreshMember();
    toast(state.premium ? 'Welcome to Buckswood Premium!' : 'Your purchase is pending.');
  } catch { /* cancelled or failed: the store showed its own message */ }
  rerender();
}

// ---------- coins ----------
const isCoins = t => Boolean(t) && COIN_PACKS.some(p => p.id === t.productIdentifier);
// Sends one paid coin pack to the server and closes it in the store once the coins are in
// the wallet. Until then the store keeps it as unfinished and settleCoins() tries again.
async function creditCoins(t) {
  const body = ANDROID ? {purchaseToken: t.purchaseToken} : {jws: t.jwsRepresentation};
  const {ok, data} = await api('/api/app-coins', {method: 'POST', body, token: state.token});
  if (ok && data.token) { state.token = data.token; state.guest = true; await store.set('token', data.token); await store.set('guest', '1'); }
  if (ok || data.final) await (ANDROID ? P.NativePurchases.consumePurchase({purchaseToken: t.purchaseToken}) : P.NativePurchases.finishTransaction({transactionId: t.transactionId})).catch(() => {});
  return {ok, ...data};
}
// Paid but not credited yet (lost connection, payment approved later). On iOS the app also
// closes its subscription purchases here, because the plugin leaves all of them open.
// One run at a time, so a purchase is never sent twice at once.
let settling = null;
function settleCoins() {
  if (!IAP) return Promise.resolve(0);
  if (!settling) settling = settle().catch(() => 0).finally(() => { settling = null; });
  return settling;
}
async function settle() {
  let added = 0;
  const list = ANDROID
    ? (await P.NativePurchases.getPurchases({productType: 'inapp'})).purchases
    : (await P.NativePurchases.getUnfinishedTransactions()).transactions;
  for (const t of list || []) {
    if (!isCoins(t)) { if (!ANDROID) await P.NativePurchases.finishTransaction({transactionId: t.transactionId}).catch(() => {}); continue; }
    if (ANDROID && t.purchaseState !== '1' && t.purchaseState !== 'PURCHASED') continue; // still pending
    try { added += (await creditCoins(t)).added || 0; } catch { /* offline: next time */ }
  }
  return added;
}
async function buyCoins(btn) {
  const pack = COIN_PACKS.find(p => p.id === btn.dataset.pack);
  if (!pack || !coinProducts[pack.id]) return;
  btn.disabled = true; btn.textContent = `Opening ${STORE}…`;
  let t = null;
  try { t = await P.NativePurchases.purchaseProduct({productIdentifier: pack.id, productType: 'inapp', quantity: 1, isConsumable: true, autoAcknowledgePurchases: false}); } catch { /* cancelled or failed: the store showed its own message */ }
  if (t) {
    // settleCoins finds this purchase in the store, together with older open ones. A run that
    // started before the purchase would miss it, so let that one end first.
    await settling;
    const added = await settleCoins();
    await refreshMember();
    toast(added ? `${added} coins added` : 'Purchase pending. Your coins follow soon.');
  }
  rerender();
}
async function unlockEpisode(btn) {
  btn.disabled = true; btn.textContent = 'Unlocking…';
  try {
    const {ok, data} = await api('/api/unlock', {method: 'POST', body: {ep: btn.dataset.unlock}, token: state.token});
    if (Array.isArray(data.unlocked)) { state.unlocked = data.unlocked; state.coins = data.coins || 0; }
    if (!ok) toast(data.error || 'This did not work. Please try again.');
    else if (data.premium) await refreshMember();
  } catch { toast('No connection. Please try again.'); }
  rerender();
}
// Balance, "unlock this episode" and the packs. Nothing without the store's own prices.
function coinsHtml(ep) {
  const packs = COIN_PACKS.filter(p => coinProducts[p.id]);
  if (!IAP || state.premium || !packs.length) return '';
  const enough = state.coins >= EP_COINS;
  const buy = packs.map(p => `<button class="pack" data-act="coins" data-pack="${p.id}"><b>${p.coins.toLocaleString('en-US')} coins</b><span>${esc(coinProducts[p.id].priceString)}</span></button>`).join('');
  return `<div class="coins"><p class="bal">${ep ? `One episode costs ${EP_COINS} coins. ` : ''}You have <b>${state.coins.toLocaleString('en-US')} coins</b>.</p>
    ${ep && enough ? `<button class="btn btn-spot btn-wide" data-act="unlock" data-unlock="${esc(ep.id)}">Unlock episode ${ep.n} · ${EP_COINS} coins</button>` : `<div class="packs">${buy}</div>`}
    ${ep ? '' : `<p class="legal">One-time purchase, charged to your ${ACCOUNT}. An episode costs ${EP_COINS} coins and stays unlocked. ${signedIn() ? 'Your coins also work on buckswood.art when you sign in with this email.' : 'Sign in with your email below to keep your coins and use them on other devices and on buckswood.art.'}</p>`}</div>`;
}
async function restorePurchases() {
  try {
    await P.NativePurchases.restorePurchases();
    await refreshApple(); await settleCoins(); await refreshMember();
    toast(state.premium ? 'Premium restored' : `No Premium purchase found for this ${ACCOUNT}`);
  } catch { toast('Restore failed. Please try again.'); }
  rerender();
}
function rerender() {
  if (stack.includes('account')) renderAccount();
  if (stack.at(-1) === 'player' && active >= 0) { const i = active; active = -1; activate(i); }
  paintMe();
}
// The offer as the stores want it: price, length, auto-renewal, terms, privacy, restore.
function offerHtml() {
  if (!IAP || state.premium) return '';
  const plans = ANDROID ? PLANS.filter(p => products[p.id] || !Object.keys(products).length) : PLANS.slice(0, 1);
  const priceOf = p => (products[p.id] ? products[p.id].priceString : '');
  const buttons = plans.map((p, i) => `<button class="btn ${i ? '' : 'btn-spot '}btn-wide" data-act="buy" data-plan="${p.id}">${ANDROID ? p.label : 'Get Premium'}${priceOf(p) ? ' · ' + esc(priceOf(p)) + ' / ' + p.per : ''}</button>`).join('');
  const terms = plans.map(p => `${p.label.toLowerCase()} subscription${priceOf(p) ? ' for ' + esc(priceOf(p)) + ' a ' + p.per : ''}`).join(' or ');
  return `<div class="offer">${buttons}
    <p class="legal">Buckswood Premium unlocks every episode of every series. ${terms[0].toUpperCase() + terms.slice(1)}, renews automatically until you cancel. ${ANDROID
      ? 'Payment is charged to your Google account. Cancel anytime in Google Play under Payments &amp; subscriptions. <a data-link="/agb">Terms</a>'
      : `Payment is charged to your Apple ID. Cancel at least 24 hours before the period ends in your Apple ID settings. <a data-link="${EULA}">Terms of Use (EULA)</a>`} · <a data-link="/datenschutz">Privacy Policy</a></p>
    <button class="btn btn-wide" data-act="restore">Restore purchases</button></div>`;
}
document.addEventListener('click', ev => {
  const a = ev.target.closest('[data-act="buy"],[data-act="coins"],[data-act="unlock"],[data-act="restore"],[data-act="manage"],.legal [data-link]');
  if (!a) return;
  ev.stopPropagation();
  if (a.dataset.act === 'buy') buyPremium(a);
  else if (a.dataset.act === 'coins') buyCoins(a);
  else if (a.dataset.act === 'unlock') unlockEpisode(a);
  else if (a.dataset.act === 'restore') restorePurchases();
  else if (a.dataset.act === 'manage') P.NativePurchases.manageSubscriptions().catch(() => {});
  else openLink(a.dataset.link);
}, true);

const FREE = () => (state.catalog && state.catalog.freeEpisodes) || 3;
const canWatch = e => e.n <= FREE() || Boolean(e.video) || state.premium || state.unlocked.includes(e.id);
const isNew = e => e.isNew || (Date.now() - Date.parse(e.date + 'T12:00:00Z') < 4 * 864e5);
const seriesById = id => state.catalog.series.find(s => s.id === id);

// ---------- navigation ----------
// A small stack of views; Android's back button and the back arrows pop it.
const stack = [];
function show(id) {
  const v = document.getElementById(id);
  if (stack[stack.length - 1] === id) return;
  stack.push(id); v.hidden = false; v.scrollTop = 0;
}
function back() {
  const id = stack.pop();
  if (!id) return false;
  document.getElementById(id).hidden = true;
  if (id === 'player') {
    const atPaywall = Boolean($('#feed .lockpanel')); // leaving a locked episode is no moment to ask
    closePlayer();
    if (!atPaywall && finishedEpisodes() >= REVIEW_AFTER) askForReview();
  }
  if (id === 'account' || id === 'series') renderHome();
  return true;
}
document.addEventListener('click', ev => { if (ev.target.closest('[data-back]')) back(); });
if (P.App) P.App.addListener('backButton', () => { if (!back()) P.App.exitApp(); });

// ---------- home ----------
function card(s, sub, extra = '') {
  return `<button class="card" data-series="${esc(s.id)}"><div class="frame"><img src="${esc(abs(s.cover))}" alt="" loading="lazy">${extra}</div><b>${esc(s.title)}</b><small>${esc(sub)}</small></button>`;
}
function epCard(s, e, extra = '') {
  return `<button class="card" data-play="${esc(s.id)}" data-ep="${esc(e.id)}"><div class="frame"><img src="${esc(abs(e.poster))}" alt="" loading="lazy">${extra}</div><b>${esc(s.title)}</b><small>Episode ${e.n}</small></button>`;
}
const plural = n => n + (n === 1 ? ' episode' : ' episodes');

function renderHome() {
  const all = state.catalog.series.slice().sort((a, b) => a.rank - b.rank);
  // Featured: the series with the newest episode.
  const newest = all.slice().sort((a, b) => (b.episodes.at(-1)?.date || '').localeCompare(a.episodes.at(-1)?.date || '') || a.rank - b.rank)[0];
  $('#hero').innerHTML = `<div class="hero">
    <img src="${esc(abs(newest.cover))}" alt="">
    ${newest.loop ? `<video src="${esc(abs(newest.loop))}" poster="${esc(abs(newest.cover))}" muted loop playsinline autoplay preload="metadata"></video>` : ''}
    <div class="txt"><span class="badge" style="position:static;display:inline-block;margin-bottom:8px">New series</span><h1>${esc(newest.title)}</h1><p>${esc(newest.hook)}</p>
      <button class="btn btn-spot" data-play="${esc(newest.id)}">${icon.play} Watch episode 1</button>
      <button class="btn" data-series="${esc(newest.id)}">Episodes</button></div></div>`;

  let rows = '';
  const cont = Object.entries(state.progress).sort((a, b) => b[1].at - a[1].at).slice(0, 10)
    .map(([id, p]) => { const s = seriesById(p.s); const e = s && s.episodes.find(x => x.id === id); return e && p.t < p.d - 5 ? {s, e, p} : null; }).filter(Boolean);
  if (cont.length) rows += `<div class="row"><h2>Continue watching</h2><div class="strip">${cont.map(({s, e, p}) => epCard(s, e, `<span class="bar" style="width:${Math.min(100, Math.round(p.t / p.d * 100))}%"></span>`)).join('')}</div></div>`;

  const fresh = [];
  for (const s of all) for (const e of s.episodes) fresh.push({s, e});
  fresh.sort((a, b) => b.e.date.localeCompare(a.e.date) || a.s.rank - b.s.rank);
  rows += `<div class="row"><h2>New episodes</h2><div class="strip">${fresh.slice(0, 12).map(({s, e}) => epCard(s, e, isNew(e) ? '<span class="badge">New</span>' : (canWatch(e) ? '' : `<span class="badge" style="background:rgba(0,0,0,.6);color:var(--bucket)">Premium</span>`))).join('')}</div></div>`;
  rows += `<div class="row"><h2>Trending</h2><div class="strip">${all.slice(0, 8).map(s => card(s, plural(s.episodes.length))).join('')}</div></div>`;
  rows += `<div class="row"><h2>All series</h2><div class="grid">${all.map(s => card(s, s.tags.slice(0, 2).join(' · '))).join('')}</div></div>`;
  $('#rows').innerHTML = rows;
  paintMe();
}
function paintMe() { $('#open-account').classList.toggle('premium', state.premium); }

document.addEventListener('click', ev => {
  const p = ev.target.closest('[data-play]');
  if (p) { openPlayer(p.dataset.play, p.dataset.ep); return; }
  const s = ev.target.closest('[data-series]');
  if (s) { openSeries(s.dataset.series); return; }
});
$('#open-account').addEventListener('click', openAccount);

// ---------- series page ----------
function openSeries(id) {
  const s = seriesById(id);
  if (!s) return;
  const locked = s.episodes.some(e => !canWatch(e));
  $('#series-body').innerHTML = `<div class="s-cover"><img src="${esc(abs(s.cover))}" alt=""></div>
    <div class="s-body"><h1>${esc(s.title)}</h1><p class="hook">${esc(s.hook)}</p>
    <div class="tags">${s.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    <button class="btn btn-spot btn-wide" data-play="${esc(s.id)}" data-ep="${esc(resumeEp(s).id)}">${icon.play} ${resumeEp(s).n > 1 ? 'Continue with episode ' + resumeEp(s).n : 'Watch episode 1'}</button>
    <p class="log">${esc(s.logline)}</p>
    ${locked ? `<p class="log" style="margin-top:0">Episodes 1–${FREE()} are free. Later episodes are part of Buckswood Premium${!state.premium && Object.keys(coinProducts).length ? ` or cost ${EP_COINS} coins each` : ''}.</p>` : ''}
    <ol class="eps">${s.episodes.map(e => `<li><button class="ep" data-play="${esc(s.id)}" data-ep="${esc(e.id)}">
      <span class="th"><img src="${esc(abs(e.poster))}" alt="" loading="lazy"></span>
      <span><small>Episode ${e.n}${isNew(e) ? ' · New' : ''}</small><b>${esc(e.title)}</b></span>
      <span class="side">${canWatch(e) ? '' : `<span class="lock">${icon.lock}</span>`}${esc(e.length)}</span></button></li>`).join('')}</ol></div>`;
  show('series');
}
function resumeEp(s) {
  // The episode watched last in this series; if it was finished, the one after it.
  let last = null;
  for (const e of s.episodes) { const p = state.progress[e.id]; if (p && (!last || p.at > last.p.at)) last = {e, p}; }
  if (!last) return s.episodes[0];
  return last.p.t >= last.p.d - 5 ? (s.episodes[last.e.n] || last.e) : last.e;
}

// ---------- player ----------
// One slide per episode of the series, scroll-snapped like Shorts/Reels. Only the
// slide on screen has a video source, so the app never downloads more than it plays.
let feedSeries = null, active = -1, io = null;

function openPlayer(seriesId, epId) {
  const s = seriesById(seriesId);
  if (!s) return;
  feedSeries = s;
  const start = Math.max(0, s.episodes.findIndex(e => e.id === epId));
  const feed = $('#feed');
  feed.innerHTML = s.episodes.map((e, i) => `<div class="slide" data-i="${i}" style="background-image:url('${esc(abs(e.poster))}')">
      <div class="paused"><i>${icon.play}</i></div>
      <div class="cap"><h3>${esc(s.title)}</h3><p>${esc(e.title)}</p><span class="eptag">Episode ${e.n} of ${s.episodes.length}</span></div>
      <div class="rail">
        <button data-act="share" aria-label="Share"><span>${icon.share}</span>Share</button>
        <button data-act="eps" aria-label="All episodes"><span>${icon.list}</span>Episodes</button>
      </div>
      <div class="progress"><i></i></div>
    </div>`).join('') + `<div class="slide end"><div><h3 style="font-size:22px">That was ${esc(s.title)}</h3><p style="color:var(--ash)">New episodes come out every day.</p><button class="btn btn-spot" data-act="home">More series</button></div></div>`;
  show('player');
  if (P.StatusBar) P.StatusBar.hide().catch(() => {});
  io = new IntersectionObserver(entries => {
    for (const en of entries) if (en.isIntersecting && en.intersectionRatio > 0.6 && en.target.dataset.i) activate(Number(en.target.dataset.i));
  }, {root: feed, threshold: [0.6]});
  feed.querySelectorAll('.slide[data-i]').forEach(el => io.observe(el));
  feed.scrollTop = start * feed.clientHeight;
  activate(start);
}

function closePlayer() {
  if (io) io.disconnect();
  io = null; active = -1;
  $('#feed').querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
  $('#feed').innerHTML = '';
  if (P.StatusBar) P.StatusBar.show().catch(() => {});
}

async function activate(i) {
  if (i === active) return;
  const feed = $('#feed');
  // Stop and unload the slide we leave.
  const prev = feed.querySelector(`.slide[data-i="${active}"]`);
  if (prev) { const v = prev.querySelector('video'); if (v) { v.pause(); v.remove(); } prev.classList.remove('playing', 'is-paused'); }
  active = i;
  const slide = feed.querySelector(`.slide[data-i="${i}"]`);
  const e = feedSeries.episodes[i];
  slide.querySelector('.lockpanel')?.remove();
  if (!canWatch(e)) { lockSlide(slide, e); return; }
  let url = e.video ? abs(e.video) : null;
  if (!url) {
    const {ok, data} = await api('/api/play?ep=' + encodeURIComponent(e.id)).catch(() => ({ok: false, data: {}}));
    if (!ok || !data.url) { if (data.locked) { state.premium = false; lockSlide(slide, e); } else toast(data.error || 'This episode is not available right now.'); return; }
    url = abs(data.url);
  }
  if (active !== i) return;
  const v = document.createElement('video');
  v.src = url; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  v.poster = abs(e.poster);
  const saved = state.progress[e.id];
  if (saved && saved.t < saved.d - 5) v.currentTime = saved.t;
  slide.prepend(v);
  const bar = slide.querySelector('.progress i');
  v.addEventListener('timeupdate', () => {
    if (!v.duration) return;
    bar.style.width = (v.currentTime / v.duration * 100) + '%';
    if (Math.floor(v.currentTime) % 3 === 0) saveProgress(e, v);
  });
  v.addEventListener('play', () => slide.classList.add('playing'));
  v.addEventListener('ended', () => {
    saveProgress(e, v);
    feed.scrollTo({top: (i + 1) * feed.clientHeight, behavior: 'smooth'});
    // End of a whole series: ask once the closing slide is on screen and the viewer is still there.
    const s = feedSeries;
    if (s.episodes.length >= 3 && i === s.episodes.length - 1) setTimeout(() => { if (feedSeries === s && !$('#player').hidden) askForReview(); }, 1500);
  });
  v.addEventListener('loadedmetadata', () => { if (saved && saved.t < saved.d - 5 && Math.abs(v.currentTime - saved.t) > 2) v.currentTime = saved.t; }, {once: true});
  v.play().catch(() => slide.classList.add('is-paused'));
}

function lockSlide(slide, e) {
  const panel = document.createElement('div');
  panel.className = 'lockpanel';
  const coins = coinsHtml(e);
  panel.innerHTML = `<div class="in"><div class="ico">${icon.lock}</div><h3>${coins ? `Episode ${e.n} is locked` : `Episode ${e.n} is a Premium episode`}</h3>
    <p>Episodes 1–${FREE()} of every series are free. From episode ${FREE() + 1} on, ${esc(feedSeries.title)} is part of Buckswood Premium${coins ? ' or can be unlocked with coins' : ''}.</p>
    ${coins}
    ${offerHtml()}
    ${signedIn()
      ? `<p>Your account (${esc(state.email || 'signed in')}) has no Premium membership right now.</p><button class="btn btn-wide" data-act="recheck">Check again</button>`
      : `<button class="btn ${IAP ? '' : 'btn-spot '}btn-wide" data-act="signin" style="margin-top:10px">Already a member? Sign in</button>`}
    <small>Swipe down to rewatch the free episodes.</small>
    <button class="help-link" data-help="purchase">Problem with a purchase? Contact us</button></div>`;
  slide.append(panel);
}

function saveProgress(e, v) {
  if (!v.duration) return;
  state.progress[e.id] = {s: feedSeries.id, t: Math.round(v.currentTime), d: Math.round(v.duration), at: Date.now()};
  clearTimeout(saveProgress.t);
  saveProgress.t = setTimeout(() => store.set('progress', JSON.stringify(state.progress)), 800);
}

$('#feed').addEventListener('click', async ev => {
  const act = ev.target.closest('[data-act]');
  const slide = ev.target.closest('.slide');
  if (act) {
    const a = act.dataset.act;
    const e = feedSeries && slide && slide.dataset.i ? feedSeries.episodes[Number(slide.dataset.i)] : null;
    if (a === 'share' && e) shareEpisode(feedSeries, e);
    if (a === 'eps') { const id = feedSeries.id; back(); openSeries(id); }
    if (a === 'home') { back(); }
    if (a === 'signin') openAccount();
    if (a === 'recheck') { await refreshMember(); active = -1; activate(Number(slide.dataset.i)); }
    return;
  }
  // Tap on the video: pause / play.
  const v = slide && slide.querySelector('video');
  if (!v) return;
  if (v.paused) { v.play(); slide.classList.remove('is-paused'); } else { v.pause(); slide.classList.add('is-paused'); }
});

// ---------- rating ----------
// Google's own rating card (Play In-App Review), Android only for now. We ask after a finished
// series, or when someone leaves the player with REVIEW_AFTER finished episodes, at most every
// REVIEW_PAUSE days. Google decides whether the card shows and never tells us the result, so
// nothing may depend on it: no reward, no "do you like the app?" question before it.
const REVIEW_AFTER = 6, REVIEW_PAUSE = 90;
const finishedEpisodes = () => Object.values(state.progress).filter(p => p.d && p.t >= p.d - 3).length;
async function askForReview() {
  if (!ANDROID || !P.InAppReview) return;
  try {
    if (Date.now() - (Number(await store.get('review-asked')) || 0) < REVIEW_PAUSE * 864e5) return;
    await store.set('review-asked', String(Date.now()));
    await P.InAppReview.requestReview();
  } catch { /* no Play Store, no network or Google's limit: carry on */ }
}

async function shareEpisode(s, e) {
  const url = `${SITE}/watch#${e.id}`;
  const text = `${s.title}, episode ${e.n}: ${e.title}`;
  try {
    if (P.Share) await P.Share.share({title: s.title, text, url, dialogTitle: 'Share this episode'});
    else if (navigator.share) await navigator.share({title: s.title, text, url});
    else { await navigator.clipboard.writeText(url); toast('Link copied'); }
  } catch { /* closed the share sheet */ }
}

// Pause when the app goes to the background.
document.addEventListener('visibilitychange', () => { if (document.hidden) document.querySelectorAll('#feed video').forEach(v => v.pause()); });

// ---------- account ----------
let challenge = null;
function openAccount() { renderAccount(); show('account'); }

function renderAccount(err = '') {
  const b = $('#account-body');
  if (signedIn()) {
    b.innerHTML = `<div class="acc"><h1>Your account</h1>
      <div class="status ${state.premium ? 'premium' : ''}"><span class="dot"></span><div><b>${state.premium ? 'Buckswood Premium' : 'Free'}</b><span style="color:var(--ash);font-size:14px">${esc(state.email || '')}</span></div></div>
      <p>${state.premium ? 'Every episode of every series is included.' : `Episodes 1–${FREE()} of every series are free.` + (state.unlocked.length ? ` Plus ${state.unlocked.length} unlocked episode${state.unlocked.length === 1 ? '' : 's'}.` : '')}</p>
      <button class="btn btn-wide" id="recheck">Refresh membership</button>
      ${coinsBlock()}
      ${appleBlock()}
      ${links()}
      <div class="list"><button id="signout">Sign out</button>${deleteButton()}</div></div>`;
    $('#recheck').onclick = async () => { await refreshMember(); renderAccount(); toast(state.premium ? 'Premium is active' : 'No Premium membership found'); };
    $('#signout').onclick = async () => { state.token = null; state.guest = false; state.coins = 0; state.email = null; state.premium = state.apple.premium; state.unlocked = []; await store.set('token', null); await store.set('email', null); renderAccount(); paintMe(); toast('Signed out'); };
  } else if (!challenge) {
    b.innerHTML = `<div class="acc">${IAP ? `<h1>Buckswood Premium</h1>${state.premium ? '' : '<p>Every episode of every series, as soon as it is out.</p>'}${appleBlock()}${coinsBlock()}<h2 style="font-size:22px;margin-top:34px">${playWeb() ? 'Watch on buckswood.art too' : state.guest ? 'Keep your coins' : 'Already a member?'}</h2>` : '<h1>Sign in</h1>'}
      <p>${state.guest ? 'Enter your email and we send you a code. Your coins and unlocked episodes are then saved to this email and also work on buckswood.art and your other devices.' : playWeb() ? 'Enter your email and we send you a code. Your Premium from Google Play then also works when you sign in on buckswood.art with this email.' : IAP ? 'Have Premium or coins from buckswood.art?' : 'Already a Buckswood member?'} ${playWeb() || state.guest ? '' : 'Enter the email address of your membership and we send you a code.'}</p>
      <input class="field" id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="you@example.com" value="${esc(state.email || '')}">
      <p class="err">${esc(err)}</p>
      <button class="btn btn-spot btn-wide" id="send">Send code</button>
      <p style="font-size:13px;margin-top:18px">Episodes 1–${FREE()} of every series are free without an account.</p>
      ${links()}${state.guest ? `<div class="list">${deleteButton()}</div>` : ''}</div>`;
    $('#send').onclick = sendCode;
    $('#email').addEventListener('keydown', ev => { if (ev.key === 'Enter') sendCode(); });
  } else {
    b.innerHTML = `<div class="acc"><h1>Enter your code</h1>
      <p>${playWeb() || state.guest ? 'A 6-character code is on its way to ' + esc(state.email) + '.' : 'If ' + esc(state.email) + ' has a Buckswood membership, a 6-character code is in its inbox now.'} It works for 15 minutes.</p>
      <input class="field code" id="code" maxlength="6" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="••••••">
      <p class="err">${esc(err)}</p>
      <button class="btn btn-spot btn-wide" id="verify">Sign in</button>
      <div class="list"><button id="again">Use another email ${icon.chev}</button></div></div>`;
    $('#verify').onclick = verifyCode;
    $('#code').addEventListener('keydown', ev => { if (ev.key === 'Enter') verifyCode(); });
    $('#again').onclick = () => { challenge = null; renderAccount(); };
    setTimeout(() => $('#code')?.focus(), 250);
  }
  const del = $('#delete', b);
  if (del) del.onclick = renderDelete;
  b.querySelectorAll('[data-link]').forEach(el => el.onclick = () => openLink(el.dataset.link));
}
// Google Play and Apple require a way to delete the account inside the app.
const deleteButton = () => `<button id="delete">${state.guest ? 'Delete coins and data' : 'Delete account'} ${icon.chev}</button>`;
function renderDelete() {
  const storeNote = state.apple.premium ? `<p>Your Premium subscription from ${STORE} is not part of this. Cancel it in your ${ANDROID ? 'Google Play' : 'Apple ID'} subscriptions if you no longer want it.</p>` : '';
  $('#account-body').innerHTML = `<div class="acc"><h1>${state.guest ? 'Delete coins and data' : 'Delete account'}</h1>
    <p>This deletes ${state.guest ? '' : `your account${state.email ? ` (${esc(state.email)})` : ''}, `}your <b>${state.coins.toLocaleString('en-US')} coins</b> and your unlocked episodes.${state.guest ? '' : ' Premium bought on buckswood.art ends right away.'} It cannot be undone, and coins are not refunded.</p>
    ${storeNote}
    <p>We keep records of payments as long as tax law requires.</p>
    <p class="err" id="delete-err"></p>
    <button class="btn btn-wide" id="delete-yes">Delete permanently</button>
    <button class="btn btn-spot btn-wide" id="delete-no" style="margin-top:10px">Keep my ${state.guest ? 'coins' : 'account'}</button></div>`;
  $('#account').scrollTop = 0;
  $('#delete-no').onclick = () => renderAccount();
  $('#delete-yes').onclick = async () => {
    const btn = $('#delete-yes'); btn.disabled = true; btn.textContent = 'Deleting…';
    let r = {ok: false, data: {}};
    try { r = await api('/api/delete-account', {method: 'POST', body: {confirm: true}, token: state.token}); } catch { r.data.error = 'No connection. Please try again.'; }
    if (!r.ok || !r.data.deleted) { btn.disabled = false; btn.textContent = 'Delete permanently'; $('#delete-err').textContent = r.data.error || 'This did not work. Please try again.'; return; }
    Object.assign(state, {token: null, guest: false, coins: 0, email: null, premium: state.apple.premium, unlocked: [], progress: {}});
    clearTimeout(saveProgress.t);
    for (const k of ['token', 'guest', 'email', 'progress']) await store.set(k, null);
    renderAccount(); paintMe(); toast('Deleted');
  };
}
const coinsBlock = () => { const c = coinsHtml(null); return c && `<h2 style="font-size:22px;margin-top:30px">Coins</h2>${c}`; };
const playWeb = () => ANDROID && state.apple.premium && Boolean(state.apple.proof);
function appleBlock() {
  if (!IAP) return '';
  if (state.apple.premium) return `<div class="status premium"><span class="dot"></span><div><b>Premium through ${ANDROID ? 'Google Play' : 'the App Store'}</b><span style="color:var(--ash);font-size:14px">Renews automatically with your ${ACCOUNT}</span></div></div><button class="btn btn-wide" data-act="manage">Manage subscription</button>`;
  return offerHtml();
}
function links() {
  return `<button class="help-row" data-help><span class="ico">${icon.help}</span><span><b>Help &amp; contact</b><small>Quick answers, or write to us</small></span>${icon.chev}</button><div class="list">
    <button data-link="/datenschutz">Privacy policy ${icon.chev}</button>
    <button data-link="/agb">Terms ${icon.chev}</button>
    <button data-link="/impressum">Imprint ${icon.chev}</button>
    </div>`;
}

// ---------- help & contact ----------
// Quick answers first, then a form. /api/support mails the message to us, so it also works
// on phones without a mail app; replies go to the email the viewer typed.
const TOPICS = [['purchase', 'Premium or coins'], ['video', 'A video does not play'], ['account', 'Sign-in or account'], ['other', 'Something else']];
const draft = {topic: '', message: '', email: ''}; // kept while the app is open, so a closed form loses nothing
function faq() {
  const store_ = ANDROID ? 'Google Play' : 'Apple ID';
  return [
    IAP && ['I paid, but episodes are still locked', `<p>Tap “Restore purchases”. Use the same ${ACCOUNT} you paid with. Bought on buckswood.art? Then sign in with the email you used there.</p><button class="btn btn-wide" data-act="restore">Restore purchases</button>`],
    IAP && ['How do I cancel Premium?', `<p>Bought in this app: cancel in your ${store_} subscriptions. You keep Premium until the end of the paid period. Bought on buckswood.art: use the cancel page there.</p>${state.apple.premium ? '<button class="btn btn-wide" data-act="manage">Manage subscription</button>' : ''}<button class="btn btn-wide" data-open="/kuendigen">Cancel a buckswood.art membership</button>`],
    IAP && Object.keys(coinProducts).length && ['How do coins work?', `<p>One episode costs ${EP_COINS} coins and stays unlocked. Sign in with your email to keep your coins if you change your phone.</p>`],
    ['A video does not load', '<p>Check your connection, then close the app completely and open it again. If it still does not play, write to us and tell us the series and episode.</p>'],
    ['I did not get my sign-in code', '<p>Look in your spam folder and check the spelling of your email. The code works for 15 minutes, you can request a new one at any time.</p>']
  ].filter(Boolean);
}
function openHelp(topic) { if (topic) draft.topic = topic; renderHelp(); show('help'); }
function renderHelp() {
  const b = $('#help-body');
  b.innerHTML = `<div class="acc"><h1>Help &amp; contact</h1>
    <div class="faq">${faq().map(([q, a]) => `<details><summary>${q}${icon.chev}</summary><div>${a}</div></details>`).join('')}</div>
    <form id="help-form" novalidate><h2>Write to us</h2>
      <p>We answer by email.</p>
      <div class="topics" role="radiogroup" aria-label="Topic">${TOPICS.map(([id, t]) => `<label><input type="radio" name="topic" value="${id}"${draft.topic === id ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
      <label class="lbl" for="help-message">Your message</label>
      <textarea class="field" id="help-message" rows="5" maxlength="4000" placeholder="What happened?">${esc(draft.message)}</textarea>
      <label class="lbl" for="help-email">Your email</label>
      <input class="field" id="help-email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="you@example.com" value="${esc(draft.email || state.email || '')}">
      <p class="err" id="help-err" role="alert"></p>
      <button class="btn btn-spot btn-wide" id="help-send" type="submit">Send message</button>
      <p class="legal">We also receive your app version${state.apple.proof ? ', your Google Play order number' : ''}${signedIn() || state.guest ? ' and your coin balance' : ''}, so we can help faster. <a data-link="/datenschutz">Privacy Policy</a></p>
      <p class="legal">Or email <a data-link="mailto:${SUPPORT_MAIL}?subject=Buckswood%20app">${SUPPORT_MAIL}</a></p>
    </form></div>`;
  b.querySelectorAll('[data-open]').forEach(el => el.onclick = () => openLink(el.dataset.open));
  const form = $('#help-form');
  form.oninput = () => { draft.topic = form.topic.value; draft.message = $('#help-message').value; draft.email = $('#help-email').value; };
  form.onsubmit = sendHelp;
}
async function sendHelp(ev) {
  ev.preventDefault();
  const email = $('#help-email').value.trim(), message = $('#help-message').value.trim(), err = $('#help-err'), btn = $('#help-send');
  err.textContent = '';
  if (!draft.topic) { err.textContent = 'Please choose a topic.'; return; }
  if (!message) { err.textContent = 'Please write a short message.'; $('#help-message').focus(); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = 'Please enter a valid email address.'; $('#help-email').focus(); return; }
  btn.disabled = true; btn.textContent = 'Sending…';
  let r = {ok: false, data: {}};
  try {
    const info = P.App ? await P.App.getInfo().catch(() => ({})) : {};
    r = await api('/api/support', {method: 'POST', token: state.token, body: {topic: draft.topic, message, email, platform: PLATFORM, version: info.version || '', ...(ANDROID && state.apple.proof ? {purchaseToken: state.apple.proof} : {})}});
  } catch { r.data.error = 'No connection. Please try again.'; }
  if (!r.ok || !r.data.ok) { btn.disabled = false; btn.textContent = 'Send message'; err.textContent = r.data.error || `This did not work. Please email ${SUPPORT_MAIL}.`; return; }
  Object.assign(draft, {topic: '', message: '', email: ''});
  $('#help-body').innerHTML = `<div class="acc sent"><div class="ico">${icon.check}</div><h1>Message sent</h1><p>Thank you. We answer to <b>${esc(email)}</b>. Please also check your spam folder.</p><button class="btn btn-wide" data-back>Done</button></div>`;
  $('#help').scrollTop = 0;
}
document.addEventListener('click', ev => {
  const h = ev.target.closest('[data-help]');
  if (!h) return;
  ev.stopPropagation(); openHelp(h.dataset.help);
}, true);

async function openLink(path) {
  if (path.startsWith('mailto:')) { window.location.href = path; return; }
  const url = /^https?:/.test(path) ? path : SITE + path;
  if (P.Browser) await P.Browser.open({url, presentationStyle: 'popover'}); else window.open(url, '_blank');
}

async function sendCode() {
  const email = ($('#email').value || '').trim().toLowerCase();
  const btn = $('#send'); btn.disabled = true; btn.textContent = 'Sending…';
  try {
    const {ok, data} = await api('/api/app-login', {method: 'POST', token: state.token, body: {email, ...(ANDROID && state.apple.proof ? {purchaseToken: state.apple.proof} : {})}});
    if (!ok) { renderAccount(data.error || 'Something went wrong. Please try again.'); return; }
    state.email = email; challenge = data.challenge; store.set('email', email);
    renderAccount();
  } catch { renderAccount('No connection. Please try again.'); }
}
async function verifyCode() {
  const code = ($('#code').value || '').trim();
  const btn = $('#verify'); btn.disabled = true; btn.textContent = 'Checking…';
  try {
    const {ok, data} = await api('/api/app-login', {method: 'POST', token: state.token, body: {challenge, code}});
    if (!ok || !data.token) { renderAccount(data.error || 'This code did not work.'); return; }
    state.token = data.token; state.guest = false; challenge = null;
    await store.set('token', data.token); await store.set('guest', null);
    if (ANDROID && state.apple.premium) await refreshApple(); // links the Play subscription to this email
    await refreshMember();
    renderAccount();
    toast(state.premium ? 'Welcome back! Premium is active.' : 'Signed in');
  } catch { renderAccount('No connection. Please try again.'); }
}

// ---------- start ----------
(async function start() {
  try { state.progress = JSON.parse(await store.get('progress')) || {}; } catch { state.progress = {}; }
  state.token = await store.get('token');
  state.guest = Boolean(await store.get('guest'));
  state.apple = {token: await store.get('appleToken'), premium: Boolean(await store.get('applePremium'))};
  state.email = await store.get('email');
  state.catalog = await loadCatalog();
  renderHome();
  if (P.SplashScreen) P.SplashScreen.hide().catch(() => {});
  if (P.StatusBar) { P.StatusBar.setStyle({style: 'DARK'}).catch(() => {}); P.StatusBar.setOverlaysWebView({overlay: true}).catch(() => {}); }
  if (IAP) {
    // capacitor.config.json tells the plugin to leave purchases open until our server has
    // confirmed them (coins). Google Play subscriptions are acknowledged right away as before.
    if (ANDROID) await P.NativePurchases.configure({autoFinishTransactions: true}).catch(() => {});
    else P.NativePurchases.addListener('transactionUpdated', async () => { if (await settleCoins()) { await refreshMember(); rerender(); } });
  }
  await Promise.all([refreshApple(), loadProduct()]);
  await settleCoins();
  await refreshMember();
  renderHome();
  // Coming back to the app: pick up new episodes and membership changes.
  if (P.App) P.App.addListener('resume', async () => { state.catalog = await loadCatalog(); await refreshApple(); await settleCoins(); await refreshMember(); if (stack.length === 0) renderHome(); });
})();
