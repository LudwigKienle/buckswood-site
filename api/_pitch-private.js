// Confidential part of the pitch deck (/pitch). Files starting with "_" are not routes
// and are never served as static files: this content only leaves the server through
// POST /api/pitch after the right password. Revenue and subscriber numbers are added
// live from Stripe by api/pitch.js; everything else is edited here.
export const PRIVATE = {
  asOf: '19 December 2026',

  team: [
    {name: 'Ludwig Kienle', role: 'Founder · Story, AI pipeline, VFX and backend'},
    {name: 'Adrian Topol', role: 'Managing partner · Sales and representation, finance'},
    {name: 'Erdi Gülac', role: 'Managing partner · Scale and Meta marketing'},
    {name: 'Li Wolfgang Schiffer', role: 'Business development · Sales and talent'},
    {name: 'Neel Ghodke', role: 'Production and backend · Microdramas'}
  ],

  network: [
    {h: 'Sister studio Badaboom', p: 'Same model in German: 224k Instagram and 264k Facebook followers (18 Dec). Joining forces in one company, with shared payments and tooling.'},
    {h: 'AI tool partners', p: 'Creator and affiliate programs with Higgsfield and ElevenLabs; introduction to the Higgsfield Creators team.'},
    {h: 'CapCut (ByteDance)', p: 'Brand partnerships team confirmed a place in the CapCut Creative Partner Program (17 Dec).'}
  ],

  pipeline: [
    {who: 'Atlantic Strategies (Boston)', what: '3 × 3-episode series for an electrical contractor', value: 'Offer $13,500–18,000', state: 'With the client'},
    {who: 'CapCut (ByteDance)', what: 'Creative Partner Program and brand partnership', value: 'Program access', state: 'Onboarding'},
    {who: 'Hollywood Branded (US agency)', what: 'US brand integrations', value: 'Agency network', state: 'Intro call'}
  ],

  pricing: [
    {h: 'Commissioned episode', v: '$1,500–2,000', p: '1.5–2 min, 9:16, subtitles, end card with logo, 2 rounds of changes, commercial rights incl. paid ads.'},
    {h: 'Pilot', v: '$5,000–6,000', p: 'One drama in three parts, credited against a larger order. 16:9 version on top.'},
    {h: 'Turnaround', v: '2–3 weeks', p: 'Per drama after the script is signed off.'}
  ],

  consumer: [
    {h: 'Premium', v: '€4.99 / month · €39.99 / year'},
    {h: 'Coins', v: '$2.99 · $6.99 · $14.99 (30 coins per episode)'},
    {h: 'Free', v: 'Episodes 1–3 of every series, with ads'}
  ],

  // Shown if Stripe can not be reached. Gross payments 13–19 Dec 2026 (Stripe, 19 Dec 08:00 UTC).
  fallback: {
    since: '2026-12-13',
    payments: 830,
    activeSubscriptions: 183,
    gross: {eur: 140317, usd: 299353},
    refunded: {eur: 0, usd: 598}
  }
};
