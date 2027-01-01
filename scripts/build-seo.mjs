// Builds the indexable pages from assets/catalog.js:
//   series/<id>.html  one static page per series (served as /series/<id>)
//   genre/<slug>.html one landing page per genre (scripts/genres.mjs)
//   index.html        static series grid, footer and ItemList between <!-- seo:… --> markers
//   sitemap.xml       every public page
//   catalog.json      the catalog for the iOS app
// Run after every catalog change:  node scripts/build-seo.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {GENRES, seriesInGenre} from './genres.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://www.buckswood.art';

const sandbox = {window: {}, localStorage: {getItem: () => null}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/catalog.js'), 'utf8'), sandbox);
const {series} = sandbox.window.BW;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const iso = len => { const [m, s] = len.split(':').map(Number); return `PT${m}M${s}S`; };
const BWX = sandbox.window.BW;
const rel = u => /^https?:/.test(u) ? u : '/' + u;
const abs = u => /^https?:/.test(u) ? u : SITE + '/' + u;
const plural = n => n + (n === 1 ? ' episode' : ' episodes');
const byRank = list => list.slice().sort((a, b) => a.rank - b.rank);
const genresOf = s => GENRES.filter(g => seriesInGenre(g, s));
const genreFor = (s, tag) => genresOf(s).find(g => g.match.test(tag));

const FOOTER = `<footer class="site">
  <div class="shell">
    <div>
      <a class="brand" href="/"><img src="/assets/mark.png" alt="" width="301" height="520"><span>BUCKSWOOD</span></a>
      <p>Original microdramas made with AI by Buckswood Studios. All characters and stories are fictional.</p>
      <p><a href="https://play.google.com/store/apps/details?id=art.buckswood.app" rel="noopener">Get the Android app on Google Play</a></p>
    </div>
    <nav aria-label="Genres">
${GENRES.map(g => `      <a href="/genre/${g.slug}">${esc(g.name.replace(/ & Undercover Boss/, ''))}</a>`).join('\n')}
    </nav>
    <nav aria-label="Footer">
      <a href="/about">About</a>
      <a href="/brands">For brands</a>
      <a href="https://www.youtube.com/@Buckswood-Studios">YouTube</a>
      <a href="https://www.instagram.com/buckswoodstudios/">Instagram</a>
      <a href="/agb">AGB</a>
      <a href="/widerruf">Widerruf</a>
      <a href="/kuendigen">Verträge hier kündigen</a>
      <a href="/impressum">Impressum</a>
      <a href="/datenschutz">Datenschutz</a>
      <button type="button" class="linkish" data-consent>Cookie settings</button>
    </nav>
  </div>
</footer>`;

const header = (cta, current) => `<header class="top">
  <div class="shell">
    <a class="brand" href="/"><img src="/assets/mark.png" alt="Buckswood Studios" width="301" height="520"><span>BUCKSWOOD</span></a>
    <nav class="tabs" aria-label="Main">
      <a href="/">Home</a>
      <a href="/#all"${current === 'series' ? ' aria-current="page"' : ''}>Series</a>
      <a href="/#plans">Plans</a>
      <a href="/about">About</a>
    </nav>
    <div class="end"><a class="btn btn-spot btn-sm" href="${cta}">Watch now</a></div>
  </div>
</header>`;

const faqHtml = (faq, id) => `<section class="row" aria-labelledby="${id}">
    <div class="row-head"><h2 id="${id}">Questions</h2></div>
    <dl class="faq">
${faq.map(([q, a]) => `      <dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join('\n')}
    </dl>
  </section>`;
const FAQ_CSS = '.faq{max-width:760px;margin:0}.faq dt{font-weight:600;letter-spacing:-.01em;margin-top:18px}.faq dd{margin:6px 0 0;color:var(--ash)}';

const mins = s => Math.round(s.eps.reduce((t, e) => { const [m, x] = e.len.split(':').map(Number); return t + m * 60 + x; }, 0) / 60);
function seriesFaq(s) {
  const n = s.eps.length, free = Math.min(n, BWX.FREE_EPS);
  return [
    [`What is ${s.title} about?`, s.log],
    [`How many episodes does ${s.title} have?`, `${s.title} has ${plural(n)} so far${n > 1 ? `, about ${mins(s)} minutes in total` : ''}. Each episode is a couple of minutes long.`],
    [`Is ${s.title} free to watch?`, n <= BWX.FREE_EPS ? `Yes, every episode of ${s.title} is free to watch online with a short ad.` : `Episodes 1 to ${free} are free to watch online with a short ad. Episodes ${free + 1} to ${n} cost ${BWX.EP_COINS} coins each, or you can watch every episode without ads with Buckswood Premium.`],
    [`Where can I watch ${s.title}?`, `Right here on buckswood.art, in your browser on any phone or computer. No app or sign-up needed for the free episodes. There is also a free Android app on Google Play.`]
  ];
}

function page(s) {
  const url = `${SITE}/series/${s.id}`;
  const first = s.eps[0];
  const desc = `${s.hook} ${s.log}`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TVSeries', '@id': url, name: s.title, url, description: s.log,
        image: `${abs(BWX.img(s.cover))}`, genre: s.tags, inLanguage: 'en',
        numberOfEpisodes: s.eps.length, startDate: first.date,
        productionCompany: {'@type': 'Organization', name: 'Buckswood Studios', url: SITE + '/'},
        trailer: {
          '@type': 'VideoObject', name: `${s.title} – Trailer`, description: s.hook,
          thumbnailUrl: [`${abs(BWX.loopImg(s))}`],
          uploadDate: first.date, duration: 'PT6S',
          contentUrl: `${abs(BWX.loopVid(s))}`
        },
        episode: s.eps.map(e => ({
          '@type': 'TVEpisode', episodeNumber: e.n, name: e.title,
          url: `${SITE}/watch#${e.id}`, datePublished: e.date, timeRequired: iso(e.len),
          image: `${abs(BWX.img(e.poster))}`
        }))
      },
      {
        '@type': 'BreadcrumbList', itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Buckswood Studios', item: SITE + '/'},
          {'@type': 'ListItem', position: 2, name: s.title, item: url}
        ]
      }
    ]
  };
  const others = series.filter(o => o !== s);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="google-adsense-account" content="ca-pub-2272299323344536">
<title>${esc(s.title)} – Short Drama Series, Watch Free Online | Buckswood Studios</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#0C0C0D">
<link rel="canonical" href="${url}">
<meta property="og:type" content="video.tv_show">
<meta property="og:site_name" content="Buckswood Studios">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(s.title)} – Buckswood Studios">
<meta property="og:description" content="${esc(s.hook)}">
<meta property="og:image" content="${abs(BWX.img(s.cover))}">
<meta property="og:image:width" content="540">
<meta property="og:image:height" content="960">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/assets/mark.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/assets/icons/icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Buckswood">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<link rel="stylesheet" href="/assets/consent.css">
<link rel="stylesheet" href="/assets/platform.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
.hero{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:clamp(24px,5vw,72px);align-items:center;padding-block:clamp(36px,6vw,72px)}
.crumbs{font-size:13px;color:var(--ash)}
.crumbs a{color:var(--ash);text-decoration:none}
.crumbs a:hover{color:var(--paper)}
.hero h1{font-size:clamp(46px,7vw,92px);font-weight:700;letter-spacing:-.035em;line-height:1;margin:14px 0}
.hero .hook{font-size:clamp(20px,2vw,26px);font-weight:600;letter-spacing:-.02em;line-height:1.2;margin:0;max-width:26ch}
.hero .log{color:var(--ash);margin:12px 0 0;max-width:58ch}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}
.trailer{width:clamp(200px,22vw,290px);aspect-ratio:9/16;max-width:100%;border-radius:14px;overflow:hidden;background:#000}
.trailer video{width:100%;height:100%;object-fit:cover}
.eplist{list-style:none;margin:0;padding:0;display:grid;gap:10px;max-width:820px}
.eplist a{display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:16px;align-items:center;padding:10px;border-radius:14px;text-decoration:none;color:var(--paper);background:var(--film)}
.eplist a:hover{background:var(--grain)}
.eplist .th{aspect-ratio:9/16;border-radius:8px;overflow:hidden}
.eplist .th img{width:100%;height:100%;object-fit:cover}
.eplist b{display:block;font-weight:600;letter-spacing:-.015em}
.eplist small{color:var(--ash);font-size:13.5px}
.eplist .len{font-size:14px;color:var(--ash);font-variant-numeric:tabular-nums;padding-right:6px}
.others{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;max-width:520px}
${FAQ_CSS}
.row-head .label a{color:inherit}
a.chip{text-decoration:none}a.chip:hover{color:var(--paper);border-color:var(--ash)}
@media (max-width:760px){.hero{grid-template-columns:1fr}.trailer{width:100%;max-width:340px}}
</style>
</head>
<body>

${header(`/watch#${first.id}`, 'series')}

<main class="shell">
  <section class="hero">
    <div>
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Buckswood Studios</a> / <a href="/#all">Series</a> / ${esc(s.title)}</nav>
      <h1>${esc(s.title)}</h1>
      <p class="hook">${esc(s.hook)}</p>
      <p class="log">${esc(s.log)}</p>
      <div class="tags">${s.tags.map(t => { const g = genreFor(s, t); return g ? `<a class="chip" href="/genre/${g.slug}">${esc(t)}</a>` : `<span class="chip">${esc(t)}</span>`; }).join('')}</div>
      <div class="acts">
        <a class="btn btn-spot" href="/watch#${first.id}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Play episode 1</a>
        <a class="btn" href="/#plans">Watch without ads</a>
      </div>
    </div>
    <div class="trailer"><video src="${rel(BWX.loopVid(s))}" poster="${rel(BWX.loopImg(s))}" muted loop playsinline autoplay preload="metadata" aria-label="${esc(s.title)} trailer"></video></div>
  </section>

  <section class="row" aria-labelledby="eps">
    <div class="row-head"><h2 id="eps">Episodes</h2><span class="label">${plural(s.eps.length)} · a new episode every day</span></div>
    <ol class="eplist">
${s.eps.map(e => `      <li><a href="/watch#${e.id}"><span class="th"><img src="${rel(BWX.img(e.poster))}" alt="${esc(s.title)}, episode ${e.n}" loading="lazy" width="540" height="960"></span><span><small>Episode ${e.n} · <time datetime="${e.date}">${new Date(e.date + 'T12:00:00Z').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'})}</time></small><b>${esc(e.title)}</b></span><span class="len">${e.len}</span></a></li>`).join('\n')}
    </ol>
  </section>

  <div class="ad-slot" data-ad-slot="3007503253" aria-label="Advertisement"></div>

  ${faqHtml(seriesFaq(s), 'faq')}

  <section class="row" aria-labelledby="more">
    <div class="row-head"><h2 id="more">More series</h2>${genresOf(s).length ? `<span class="label">Browse ${genresOf(s).map(g => `<a href="/genre/${g.slug}">${esc(g.name.replace(/ & Undercover Boss/, '').toLowerCase())}</a>`).join(' · ')}</span>` : ''}</div>
    <div class="others">
${others.map(o => `      <a class="card reveal" href="/series/${o.id}"><div class="frame"><img class="still" src="${rel(BWX.img(o.cover))}" alt="${esc(o.title)}" loading="lazy" width="540" height="960"><div class="cap"><b>${esc(o.title)}</b><small>${plural(o.eps.length)}</small></div></div></a>`).join('\n')}
    </div>
  </section>
</main>

${FOOTER}
<script src="/assets/consent.js"></script>
<script src="/assets/account.js" defer></script>
<script src="/assets/app-hint.js" defer></script>
<script src="/assets/adsense.js" defer></script>
<script>if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.querySelectorAll('video').forEach(function(v){v.removeAttribute('autoplay');v.pause()})</script>
</body>
</html>
`;
}

fs.mkdirSync(path.join(root, 'series'), {recursive: true});
for (const s of series) fs.writeFileSync(path.join(root, 'series', s.id + '.html'), page(s));

const card = (s, sub) => `<a class="card reveal" href="/series/${s.id}"><div class="frame"><img class="still" src="${rel(BWX.img(s.cover))}" alt="${esc(s.title)}" loading="lazy" width="540" height="960"><div class="cap"><b>${esc(s.title)}</b><small>${esc(sub)}</small></div></div></a>`;

function genrePage(g) {
  const url = `${SITE}/genre/${g.slug}`;
  const list = byRank(series.filter(s => seriesInGenre(g, s)));
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': url, url, name: g.title, description: g.description, inLanguage: 'en',
        isPartOf: {'@type': 'WebSite', name: 'Buckswood Studios', url: SITE + '/'},
        mainEntity: {
          '@type': 'ItemList', numberOfItems: list.length,
          itemListElement: list.map((s, i) => ({'@type': 'ListItem', position: i + 1, url: `${SITE}/series/${s.id}`, name: s.title}))
        }
      },
      {
        '@type': 'BreadcrumbList', itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Buckswood Studios', item: SITE + '/'},
          {'@type': 'ListItem', position: 2, name: g.name, item: url}
        ]
      }
    ]
  };
  const others = GENRES.filter(o => o !== g);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="google-adsense-account" content="ca-pub-2272299323344536">
<title>${esc(g.title)} | Buckswood Studios</title>
<meta name="description" content="${esc(g.description)}">
<meta name="theme-color" content="#0C0C0D">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Buckswood Studios">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(g.name)} – Buckswood Studios">
<meta property="og:description" content="${esc(g.description)}">
<meta property="og:image" content="${SITE}/assets/microdramas/banner.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/assets/mark.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/assets/icons/icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Buckswood">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<link rel="stylesheet" href="/assets/consent.css">
<link rel="stylesheet" href="/assets/platform.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
.intro{padding-block:clamp(36px,6vw,72px) 8px;max-width:760px}
.crumbs{font-size:13px;color:var(--ash)}
.crumbs a{color:var(--ash);text-decoration:none}
.crumbs a:hover{color:var(--paper)}
.intro h1{font-size:clamp(40px,6vw,76px);font-weight:700;letter-spacing:-.035em;line-height:1.02;margin:14px 0 18px}
.intro p{color:var(--ash);margin:0 0 12px;font-size:17px;line-height:1.55}
.slist{list-style:none;margin:0;padding:0;display:grid;gap:14px;max-width:880px}
.slist a{display:grid;grid-template-columns:96px minmax(0,1fr);gap:18px;align-items:center;padding:12px;border-radius:14px;text-decoration:none;color:var(--paper);background:var(--film)}
.slist a:hover{background:var(--grain)}
.slist .th{aspect-ratio:9/16;border-radius:8px;overflow:hidden}
.slist .th img{width:100%;height:100%;object-fit:cover}
.slist h3{margin:0;font-size:20px;letter-spacing:-.02em}
.slist .hk{margin:4px 0 0;font-weight:600}
.slist .lg{margin:6px 0 0;color:var(--ash);font-size:14.5px}
.slist small{display:block;margin-top:8px;color:var(--ash);font-size:13px}
.tags{display:flex;flex-wrap:wrap;gap:8px}
a.chip{text-decoration:none}a.chip:hover{color:var(--paper);border-color:var(--ash)}
${FAQ_CSS}
</style>
</head>
<body>

${header(list.length ? `/watch#${list[0].eps[0].id}` : '/watch', 'series')}

<main class="shell">
  <section class="intro">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Buckswood Studios</a> / <a href="/#all">Series</a> / ${esc(g.name)}</nav>
    <h1>${esc(g.name)}</h1>
${g.intro.map(p => `    <p>${esc(p)}</p>`).join('\n')}
  </section>

  <section class="row" aria-labelledby="list">
    <div class="row-head"><h2 id="list">${list.length} ${esc(g.name.toLowerCase())} to watch</h2><span class="label">Ranked by views this week</span></div>
    <ol class="slist">
${list.map(s => `      <li><a href="/series/${s.id}"><span class="th"><img src="${rel(BWX.img(s.cover))}" alt="${esc(s.title)}" loading="lazy" width="540" height="960"></span><div><h3>${esc(s.title)}</h3><p class="hk">${esc(s.hook)}</p><p class="lg">${esc(s.log)}</p><small>${plural(s.eps.length)} · ${esc(s.tags.join(' · '))}</small></div></a></li>`).join('\n')}
    </ol>
  </section>

  <div class="ad-slot" data-ad-slot="3007503253" aria-label="Advertisement"></div>

  ${faqHtml(g.faq, 'faq')}

  <section class="row" aria-labelledby="genres">
    <div class="row-head"><h2 id="genres">More genres</h2></div>
    <div class="tags">${others.map(o => `<a class="chip" href="/genre/${o.slug}">${esc(o.name)}</a>`).join('')}</div>
  </section>
</main>

${FOOTER}
<script src="/assets/consent.js"></script>
<script src="/assets/account.js" defer></script>
<script src="/assets/app-hint.js" defer></script>
<script src="/assets/adsense.js" defer></script>
</body>
</html>
`;
}

fs.mkdirSync(path.join(root, 'genre'), {recursive: true});
for (const g of GENRES) fs.writeFileSync(path.join(root, 'genre', g.slug + '.html'), genrePage(g));

// index.html: crawlable copies of what the page script renders, between markers.
// The script replaces the grid on load; search engines and no-JS visitors see these.
const fill = (html, name, body) => {
  const re = new RegExp(`(<!-- seo:${name} -->)[\\s\\S]*?(<!-- /seo:${name} -->)`);
  if (!re.test(html)) throw new Error(`index.html: marker seo:${name} missing`);
  return html.replace(re, `$1\n${body}\n$2`);
};
let home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
home = fill(home, 'grid', byRank(series).map(s => '      ' + card(s, s.tags.join(' · '))).join('\n'));
home = fill(home, 'footer-series', byRank(series).map(s => `      <a href="/series/${s.id}">${esc(s.title)}</a>`).join('\n'));
home = fill(home, 'genres', GENRES.map(g => `        <a class="chip" href="/genre/${g.slug}">${esc(g.name)}</a>`).join('\n'));
home = fill(home, 'itemlist', `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'ItemList', name: 'Buckswood short drama series',
  itemListElement: byRank(series).map((s, i) => ({'@type': 'ListItem', position: i + 1, url: `${SITE}/series/${s.id}`, name: s.title}))
})}</script>`);
fs.writeFileSync(path.join(root, 'index.html'), home);

const latest = series.flatMap(s => s.eps.map(e => e.date)).sort().pop();
const urls = [
  {loc: '/', lastmod: latest, priority: '1.0'},
  ...series.map(s => ({loc: `/series/${s.id}`, lastmod: s.eps.map(e => e.date).sort().pop(), priority: '0.9'})),
  ...GENRES.map(g => ({loc: `/genre/${g.slug}`, lastmod: series.filter(s => seriesInGenre(g, s)).flatMap(s => s.eps.map(e => e.date)).sort().pop(), priority: '0.8'})),
  {loc: '/watch', lastmod: latest, priority: '0.7'},
  {loc: '/brands', priority: '0.7'},
  {loc: '/about', lastmod: latest, priority: '0.5'},
  {loc: '/editor', priority: '0.3'}
];
fs.writeFileSync(path.join(root, 'sitemap.xml'),
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`);
// catalog.json: the same catalog for the iOS app. Paid episodes have no "video";
// the app asks /api/play for them once they are unlocked.
const {FREE_EPS, EP_COINS} = sandbox.window.BW;
fs.writeFileSync(path.join(root, 'catalog.json'), JSON.stringify({
  freeEpisodes: FREE_EPS, episodeCoins: EP_COINS, updated: latest,
  series: series.map(s => ({
    id: s.id, title: s.title, rank: s.rank, tags: s.tags, hook: s.hook, logline: s.log,
    cover: `${rel(BWX.img(s.cover))}`, loop: `${rel(BWX.loopVid(s))}`,
    episodes: s.eps.map(e => ({
      id: e.id, n: e.n, title: e.title, length: e.len, date: e.date, isNew: Boolean(e.isNew),
      poster: `${rel(BWX.img(e.poster))}`,
      ...(e.locked ? {locked: true} : {video: rel(BWX.freeSrc(e))})
    }))
  }))
}, null, 1) + '\n');

console.log(`wrote ${series.length} series pages, ${GENRES.length} genre pages, index.html, sitemap.xml (${urls.length} urls) and catalog.json`);
