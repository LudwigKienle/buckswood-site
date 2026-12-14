// Buckswood app. Plain JS, no build step: Capacitor's native bridge provides the plugins
// as window.Capacitor.Plugins and (CapacitorHttp) routes fetch() through native code,
// so requests to buckswood.art need no CORS.
//
// Store rules this file follows (see ../README.md):
// - No prices, no buy buttons, no links to buy anywhere. The app is a "reader" app:
//   free episodes for everyone, paid ones for members who already have Premium or
//   unlocked them on buckswood.art. Purchases inside the app would have to go through
//   Apple/Google in-app purchase (planned for a later version).
// - No ads and no tracking in this version.

const SITE = 'https://www.buckswood.art';
const P = (window.Capacitor && window.Capacitor.Plugins) || {};
const native = Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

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
  token: null,         // signed session from /api/app-login
  email: null,
  premium: false,
  unlocked: [],
  progress: {},        // episode id → seconds watched
  last: null           // {series, ep} last watched
};

async function api(path, opts = {}) {
  const headers = {'Accept': 'application/json', ...(opts.body ? {'Content-Type': 'application/json'} : {}), ...(state.token ? {Authorization: 'Bearer ' + state.token} : {})};
  const res = await fetch(SITE + path, {method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined});
  let data = {};
  try { data = await res.json(); } catch {}
  return {ok: res.ok, status: res.status, data};
}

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
  if (!state.token) { state.premium = false; state.unlocked = []; return; }
  try {
    const {ok, status, data} = await api('/api/me');
    if (!ok) return;
    if (data.token) { state.token = data.token; store.set('token', data.token); }
    if (status === 200 && data.member === undefined && !data.premium) {
      // The server no longer knows this session (e.g. it was signed out everywhere).
      state.token = null; store.set('token', null);
    }
    state.premium = Boolean(data.premium);
    state.unlocked = data.unlocked || [];
  } catch { /* offline: keep what we had */ }
  paintMe();
}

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
  if (id === 'player') closePlayer();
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
    ${locked ? `<p class="log" style="margin-top:0">Episodes 1–${FREE()} are free. Later episodes are part of Buckswood Premium.</p>` : ''}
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
  });
  v.addEventListener('loadedmetadata', () => { if (saved && saved.t < saved.d - 5 && Math.abs(v.currentTime - saved.t) > 2) v.currentTime = saved.t; }, {once: true});
  v.play().catch(() => slide.classList.add('is-paused'));
}

function lockSlide(slide, e) {
  const panel = document.createElement('div');
  panel.className = 'lockpanel';
  panel.innerHTML = `<div class="in"><div class="ico">${icon.lock}</div><h3>Episode ${e.n} is a Premium episode</h3>
    <p>Episodes 1–${FREE()} of every series are free. From episode ${FREE() + 1} on, ${esc(feedSeries.title)} is part of Buckswood Premium.</p>
    ${state.token
      ? `<p>Your account (${esc(state.email || 'signed in')}) has no Premium membership right now.</p><button class="btn btn-wide" data-act="recheck">Check again</button>`
      : `<button class="btn btn-spot btn-wide" data-act="signin">Already a member? Sign in</button>`}
    <small>Swipe down to rewatch the free episodes.</small></div>`;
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
  if (state.token) {
    b.innerHTML = `<div class="acc"><h1>Your account</h1>
      <div class="status ${state.premium ? 'premium' : ''}"><span class="dot"></span><div><b>${state.premium ? 'Buckswood Premium' : 'Free'}</b><span style="color:var(--ash);font-size:14px">${esc(state.email || '')}</span></div></div>
      <p>${state.premium ? 'Every episode of every series is included.' : `Episodes 1–${FREE()} of every series are free.` + (state.unlocked.length ? ` Plus ${state.unlocked.length} unlocked episode${state.unlocked.length === 1 ? '' : 's'}.` : '')}</p>
      <button class="btn btn-wide" id="recheck">Refresh membership</button>
      ${links()}
      <div class="list"><button id="signout">Sign out</button></div></div>`;
    $('#recheck').onclick = async () => { await refreshMember(); renderAccount(); toast(state.premium ? 'Premium is active' : 'No Premium membership found'); };
    $('#signout').onclick = async () => { state.token = null; state.email = null; state.premium = false; state.unlocked = []; await store.set('token', null); await store.set('email', null); renderAccount(); paintMe(); toast('Signed out'); };
  } else if (!challenge) {
    b.innerHTML = `<div class="acc"><h1>Sign in</h1>
      <p>Already a Buckswood member? Enter the email address of your membership and we send you a code.</p>
      <input class="field" id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="you@example.com" value="${esc(state.email || '')}">
      <p class="err">${esc(err)}</p>
      <button class="btn btn-spot btn-wide" id="send">Send code</button>
      <p style="font-size:13px;margin-top:18px">Episodes 1–${FREE()} of every series are free without an account.</p>
      ${links()}</div>`;
    $('#send').onclick = sendCode;
    $('#email').addEventListener('keydown', ev => { if (ev.key === 'Enter') sendCode(); });
  } else {
    b.innerHTML = `<div class="acc"><h1>Enter your code</h1>
      <p>If ${esc(state.email)} has a Buckswood membership, a 6-character code is in its inbox now. It works for 15 minutes.</p>
      <input class="field code" id="code" maxlength="6" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="••••••">
      <p class="err">${esc(err)}</p>
      <button class="btn btn-spot btn-wide" id="verify">Sign in</button>
      <div class="list"><button id="again">Use another email ${icon.chev}</button></div></div>`;
    $('#verify').onclick = verifyCode;
    $('#code').addEventListener('keydown', ev => { if (ev.key === 'Enter') verifyCode(); });
    $('#again').onclick = () => { challenge = null; renderAccount(); };
    setTimeout(() => $('#code')?.focus(), 250);
  }
  b.querySelectorAll('[data-link]').forEach(el => el.onclick = () => openLink(el.dataset.link));
}
function links() {
  return `<div class="list">
    <button data-link="/datenschutz">Privacy policy ${icon.chev}</button>
    <button data-link="/agb">Terms ${icon.chev}</button>
    <button data-link="/impressum">Imprint ${icon.chev}</button>
    <button data-link="mailto:luikienle@gmail.com?subject=Buckswood%20app">Contact &amp; support ${icon.chev}</button></div>`;
}
async function openLink(path) {
  if (path.startsWith('mailto:')) { window.location.href = path; return; }
  const url = SITE + path;
  if (P.Browser) await P.Browser.open({url, presentationStyle: 'popover'}); else window.open(url, '_blank');
}

async function sendCode() {
  const email = ($('#email').value || '').trim().toLowerCase();
  const btn = $('#send'); btn.disabled = true; btn.textContent = 'Sending…';
  try {
    const {ok, data} = await api('/api/app-login', {method: 'POST', body: {email}});
    if (!ok) { renderAccount(data.error || 'Something went wrong. Please try again.'); return; }
    state.email = email; challenge = data.challenge; store.set('email', email);
    renderAccount();
  } catch { renderAccount('No connection. Please try again.'); }
}
async function verifyCode() {
  const code = ($('#code').value || '').trim();
  const btn = $('#verify'); btn.disabled = true; btn.textContent = 'Checking…';
  try {
    const {ok, data} = await api('/api/app-login', {method: 'POST', body: {challenge, code}});
    if (!ok || !data.token) { renderAccount(data.error || 'This code did not work.'); return; }
    state.token = data.token; challenge = null;
    await store.set('token', data.token);
    await refreshMember();
    renderAccount();
    toast(state.premium ? 'Welcome back! Premium is active.' : 'Signed in');
  } catch { renderAccount('No connection. Please try again.'); }
}

// ---------- start ----------
(async function start() {
  try { state.progress = JSON.parse(await store.get('progress')) || {}; } catch { state.progress = {}; }
  state.token = await store.get('token');
  state.email = await store.get('email');
  state.catalog = await loadCatalog();
  renderHome();
  if (P.SplashScreen) P.SplashScreen.hide().catch(() => {});
  if (P.StatusBar) { P.StatusBar.setStyle({style: 'DARK'}).catch(() => {}); P.StatusBar.setOverlaysWebView({overlay: true}).catch(() => {}); }
  await refreshMember();
  renderHome();
  // Coming back to the app: pick up new episodes and membership changes.
  if (P.App) P.App.addListener('resume', async () => { state.catalog = await loadCatalog(); await refreshMember(); if (stack.length === 0) renderHome(); });
})();
