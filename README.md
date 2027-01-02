# Buckswood Studios – buckswood.art

Static site on Vercel (`vercel.json`: no build, clean URLs). Pushing to `main` deploys live.

| URL | File | What |
|---|---|---|
| `/` | `index.html` | Microdrama platform home: featured banner, trending, new episodes, all series, plans |
| `/watch` | `watch.html` | Vertical player, deep links like `/watch#the-new-cleaner-2` |
| `/about` | `about.html` | Studio, results and the case, partner contact |
| `/series/<id>` | `series/*.html` | One indexable page per series (generated) |
| `/impressum`, `/datenschutz` | `impressum.html`, `datenschutz.html` | Legal pages |
| `/editor` | `editor.html` | Old landing page of the AI Video Production Editor (moves elsewhere) |
| `/microdramas` | redirect | → `/` |

Series and episodes live in one place: `assets/catalog.js`. Shared look: `assets/platform.css`.
After changing the catalog run `node scripts/build-seo.mjs`: it rebuilds `series/*.html` and `sitemap.xml`.
Fonts are self-hosted in `assets/fonts/` (no Google Fonts requests).

**Deploy:** pushing to `main` does not deploy on its own; trigger a production deployment in Vercel (or via the Vercel MCP `create_deployment`, target production).
Local preview: any static server that maps `/watch` to `watch.html` (e.g. `npx serve`).

## Microdramas

- Episodes: `media/episodes/` (720p MP4). Newer episodes are hosted on the Higgsfield CDN instead: in `assets/catalog.js` an episode can have `src` (full video URL), and `poster`, `cover`, `loop` (+ `loopImg`) can be full https URLs instead of file names in `assets/microdramas/`. Paid episodes hosted that way go into the Vercel env var `PAID_EPISODE_URLS` (JSON `{"<episode-id>":"https://…"}`), which `/api/play` checks before Vercel Blob. To add one: encode it to 720×1280 H.264 with faststart, add a poster still to `assets/microdramas/`, add an entry in `assets/catalog.js`.
- Free viewers get a pre-roll ad through the Google IMA SDK; Premium viewers get none. Settings sit at the top of the script in `watch.html`:
  - `AD_TAG`: currently Google's public **sample** tag. Replace it with the VAST tag of your own Google Ad Manager ad unit before launch.
  - `STRIPE_LINK`: Stripe Payment Link for Premium. Empty = "Notify me" mail link.
  - `AD_EVERY`: one ad before every Nth episode.
- Premium is a **prototype**: the flag lives in the viewer's browser (`localStorage`), and the dialog has a "Preview" switch. Before charging money, Premium has to come from a server (login + Stripe webhook).
- Consent: Google's certified EU consent message (AdSense → Privacy & messaging, published for buckswood.art) shows with the AdSense script (`assets/adsense.js`, viewers without Premium only). `assets/consent.js` only wires the footer link "Cookie settings" to reopen Google's message.

### Coins for video ads
- `assets/rewarded.js` shows "Watch a video ad, +5 coins" on the lock screen, in the coin sheets and in the story chat. It uses a Google rewarded ad (Google Publisher Tag) and only appears when Google really has an ad ready.
- `AD_UNIT` at the top is the Ad Manager ad unit `buckswood-rewarded`; empty = off.
- Coins per ad and ads per day: `AD_COINS`, `ADS_PER_DAY` in `api/_wallet.js` **and** `assets/catalog.js`.
- `api/ad-reward.js` credits the coins (signed ticket, minimum time, daily limit).

### Connecting Google Ad Manager
1. Create an AdSense account (adsense.google.com) for www.buckswood.art and wait for approval.
2. Open Google Ad Manager (admanager.google.com) with the same Google account and link AdSense.
3. Inventory → Ad units → new unit "buckswood-preroll", type video. Copy its VAST tag into `AD_TAG` in `watch.html`.
4. `ads.txt` and the `google-adsense-account` meta tag are in place for publisher pub-2272299323344536 (AdSense, 2026-11-12).
5. Privacy & messaging → create a European regulations (GDPR) message. Google's certified consent message then replaces `assets/consent.js`; keep the rule that the IMA SDK loads only after consent.

## Premium on another device

`/premium` has an "Already Premium?" form. `POST /api/login` looks up the Stripe
customer by email and sends a sign-in link through Resend (needs `RESEND_API_KEY`
and a verified sending domain). The link (`GET /api/login?t=…`) is valid for 30
minutes and sets the `bw_premium` cookie; `/api/me` then checks the subscription
with Stripe. The answer never says whether an address is a customer.

Test access: the owner address (`OWNER` in `api/_mail.js`) and any address in env
`PREMIUM_EMAILS` (comma list) count as Premium without a subscription. Sign in with
the email link on `/premium`.

## Support form and tickets

`POST /api/support` mails the message from the app's "Help & contact" page to us and then opens a ticket in
the ELAT intranet (`POST /api/site/tickets` there). It proves itself with the OIDC token Vercel issues to
this project's production deployment, so there is no key. If ELAT is down, the mail still goes out.

## Sales per series for the ELAT intranet

`GET /api/elat-stats` gives the team intranet (elat-intranet.vercel.app) daily Stripe totals, sales
per series and how many viewers unlocked each episode. Sums only, no customer data. There is no key:
the intranet proves itself with the OIDC token Vercel issues to its production deployment
(`api/_oidc.js` names the one project that may call). Coin checkouts are matched to a series through
`cancel_url`, Premium through `metadata.ep` (set since 26 Dec 2026 when Premium is bought on /watch).
