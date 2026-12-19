// Content of the pitch deck at /pitch. Edit the numbers and texts here: everyone
// with the link sees the new version on the next page load (no build step).
// Sensitive numbers do NOT go here (this file is public): they live in
// api/_pitch-private.js and are only sent after the password (see api/pitch.js).
window.PITCH = {
  asOf: '19 December 2026',

  links: {
    website: 'https://www.buckswood.art',
    instagram: 'https://www.instagram.com/buckswoodstudios/',
    youtube: 'https://www.youtube.com/@Buckswood-Studios',
    tiktok: 'https://www.tiktok.com/@buckswoodstudios',
    email: 'luikienle@gmail.com',
    whatsapp: '4915236760377'
  },

  // 1 · Who we are
  team: [
    {name: 'Ludwig Kienle', role: 'Founder · Writer & Director', text: 'Writes and directs every series and built the AI production pipeline behind it.'},
    {name: 'Li Schiffer', role: 'Business Development & Talent', text: 'Brand partnerships, platforms and the creative network around the studio.'},
    {name: 'Partners', role: 'Production · Growth · Sales', text: 'Managing partners for sales and representation, paid social growth, and a production and backend lead.'}
  ],
  dna: [
    {h: 'Stories people finish', p: 'Two-minute episodes built around one feeling: the moment the room finds out who someone really is. Every episode ends on a cliffhanger.'},
    {h: 'Studio speed', p: 'Script, cast, sets, edit and subtitles in one AI pipeline. A complete six-episode series goes from idea to release in about a day.'},
    {h: 'Cinema, not slop', p: 'Close-ups, acting direction and real continuity of faces and sets. Every episode is labelled as AI-made, and audiences still ask for Part 4.'}
  ],

  // 2 · The story so far (oldest first)
  timeline: [
    {date: 'Nov 2026', h: 'First series', p: '“The New Cleaner” passes 600k views on YouTube Shorts in its first days. Viewers flood the comments asking for Part 2.'},
    {date: '30 Nov', h: '2.1M views in 28 days', p: 'YouTube: 2.1M views and 3.2k subscribers. Instagram: about 7k followers.'},
    {date: '13 Dec', h: 'Own platform goes live', p: 'buckswood.art launches with Stripe: episodes 1–3 free, the finale behind coins or Premium. Paying customers on day one.'},
    {date: '14 Dec', h: '11.8M views', p: 'A single episode reaches 5.4M views on Instagram. 238k followers. TikTok and the iOS/Android app are started.'},
    {date: '15–17 Dec', h: 'Five series in three days', p: 'The Santa Suit, Last Chair, The Shoe Shine, The Tree Guy and The Coat Check: 30 episodes produced and released.'},
    {date: '16–17 Dec', h: 'Industry knocks', p: 'Talks with CapCut (ByteDance) and a US brand-integration agency. Buckswood is offered a place in the CapCut Creative Partner Program.'},
    {date: '19 Dec', h: '471k followers', p: 'Instagram grows from 7k to 471k followers in under three weeks. YouTube from 3.2k to 37k subscribers.'}
  ],

  // 3 · Traction & numbers (public)
  kpis: [
    {v: '471k', l: 'Instagram followers', s: 'from ~7k on 30 Nov'},
    {v: '37.2k', l: 'YouTube subscribers', s: 'from 3.2k on 30 Nov'},
    {v: '10.7M', l: 'views on our last 12 Reels', s: '16–18 Dec, in three days'},
    {v: '5.4M', l: 'views on a single episode', s: 'Instagram Reel'}
  ],
  engagement: [
    {v: '119k', l: 'likes on the last 12 Reels'},
    {v: '4.9k', l: 'comments on the last 12 Reels'},
    {v: '2.1M', l: 'views on one Reel within three days'},
    {v: '4', l: 'platforms: Instagram, YouTube, TikTok, Facebook'}
  ],
  demographics: {
    note: 'YouTube Studio, 28 days to 2 Dec 2026',
    rows: [
      {l: 'Age 65+', v: 61}, {l: 'Age 55–64', v: 20}, {l: 'Male', v: 56}, {l: 'From the US', v: 34}
    ],
    text: 'An audience that advertisers find hard to reach on social video: older, US-heavy, and willing to pay to see how the story ends.'
  },

  // 4 · Business model
  revenue: [
    {h: 'Brand partnerships', now: 'In talks', p: 'Products written into the story instead of pre-roll ads: the brand becomes part of the scene the audience waits for.'},
    {h: 'Subscriptions', now: 'Live', p: 'Buckswood Premium: €4.99/month or €39.99/year. Every episode of every story, no ads.'},
    {h: 'Pay per episode', now: 'Live', p: 'Coins from $2.99 unlock single finale episodes. One tap from the Reel to Part 4.'},
    {h: 'Advertising', now: 'Live', p: 'Display and pre-roll video ads for free viewers on buckswood.art; platform revenue programs on YouTube and Facebook.'},
    {h: 'Commissioned series', now: 'Live', p: 'Microdramas made for companies and agencies, delivered in 9:16 and 16:9 with commercial rights.'},
    {h: 'Distribution & licensing', now: 'Next', p: 'iOS and Android app, non-exclusive licensing of the back catalogue, localised versions for new markets.'}
  ],
  funnel: [
    {h: 'Free on social', p: 'Parts 1–3 on Instagram, YouTube, TikTok and Facebook.'},
    {h: 'Tap “Part 4”', p: 'Link in the Reel and bio leads straight to the next episode.'},
    {h: 'Pay to finish', p: 'Coins for one episode or Premium for everything.'},
    {h: 'Stay for the next story', p: 'A new series every few days keeps subscribers.'}
  ],
  models: [
    {h: 'Originals', p: 'Our own series, our own IP, monetised on every platform.'},
    {h: 'Branded series', p: 'A brand or product built into an original story, released on our channels.'},
    {h: 'Commissioned', p: 'A series for a client’s own channels or paid campaigns, on brief.'},
    {h: 'Cinematic formats', p: '16:9 short films and longer episodes for YouTube and streaming.'}
  ],

  // 5 · Growth potential
  levers: [
    {h: 'More output', p: 'The pipeline already ships a full series per day. Every new series is a new entry point into the funnel.'},
    {h: 'More platforms', p: 'TikTok started 14 Dec with 47 episodes scheduled; Facebook Reels and the phone apps follow.'},
    {h: 'More markets', p: 'Localised voices and subtitles for Spanish, Portuguese and German-speaking audiences.'},
    {h: 'More per viewer', p: 'Yearly plans, bundles and brand integrations raise revenue per fan without more ads.'}
  ],
  milestones: [
    'iOS and Android app in the stores',
    'First branded series with a consumer brand',
    'CapCut Creative Partner Program',
    'First 16:9 cinematic short film series',
    'Localised versions of the best-performing series'
  ],

  // 6 · Vision
  vision: {
    lead: 'Buckswood is building an AI-driven entertainment studio, not a feed of automated shorts.',
    pillars: [
      {h: 'Vertical series', p: 'The engine we have today: fast, binge-able stories with a built-in path to payment.'},
      {h: 'Cinematic long form', p: '16:9 short films and longer episodes with the same faces, sets and craft. Our first sci-fi shorts are already on YouTube.'},
      {h: 'Brand worlds', p: 'Integrations that feel like story, not advertising, produced at the speed of a social campaign.'},
      {h: 'Our own tools', p: 'A production suite from script to storyboard, set design, edit and sound, built in-house and used every day.'}
    ],
    network: 'The creative and production network behind this is already in place: writers, directors, editors, a sister studio and partnerships with the AI tools we use.'
  },

  // 7 · Closing
  closing: {
    h: 'From zero to 471k in under three weeks.',
    p: 'We have the audience, the pipeline and paying customers. Next is scale: more stories, more platforms, and partners who want to be part of them.',
    asks: ['Brand partnerships and product integrations', 'Distribution and platform partnerships', 'Commissioned series for companies and agencies', 'Strategic investment to scale production']
  }
};
