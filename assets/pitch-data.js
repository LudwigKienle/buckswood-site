// Content of the pitch deck at /pitch. Edit the numbers and texts here: everyone
// with the link sees the new version on the next page load (no build step).
// Sensitive numbers do NOT go here (this file is public): they live in
// api/_pitch-private.js and are only sent after the password (see api/pitch.js).
window.PITCH = {
  asOf: '23 December 2026',

  links: {
    website: 'https://www.buckswood.art',
    instagram: 'https://www.instagram.com/buckswoodstudios/',
    youtube: 'https://www.youtube.com/@Buckswood-Studios',
    tiktok: 'https://www.tiktok.com/@buckswoodstudios',
    facebook: 'https://www.facebook.com/profile.php?id=61595147558757',
    email: 'luikienle@gmail.com',
    whatsapp: '4915236760377'
  },

  // 1 · Who we are
  team: [
    {name: 'Adrian Topol', role: 'Founder · Sales & Representation', text: 'Sales, representation and partnerships: takes our series and brand formats to partners and new markets.'},
    {name: 'Erdi Gülac', role: 'Founder · Scale & Growth', text: 'Growth and scale: platforms, channels and the release rhythm across the studio.'},
    {name: 'Ludwig Kienle', role: 'Founder · Writer, Director, VFX & Product Design', text: 'Develops every series, sets the visual direction, supervises the VFX, designs our products and built the automated production pipeline behind it.'},
    {name: 'Li Wolfgang Schiffer', role: 'Business Development & Talent', text: 'Brand partnerships, platforms, talent and the creative network around the studio.'},
    {name: 'Neel Ghodke', role: 'Production Lead · Technology', text: 'Runs production, postproduction and the technology behind the daily releases.'}
  ],
  dna: [
    {h: 'Stories people finish', p: 'Two-minute episodes built around one feeling: the moment the room finds out who someone really is. Every episode ends on a cliffhanger.'},
    {h: 'Film taste, human control', p: 'A team with a film and VFX background sets the stories, the look and the standard. People approve every story and check every episode before it goes out.'},
    {h: 'Automation at studio speed', p: 'Our own pipeline automates the heavy lifting: script drafts, characters, sets, generation, edit and subtitles. A complete six-episode series goes from idea to release in about a day.'}
  ],

  // 2 · The story so far (oldest first)
  timeline: [
    {date: '10 Nov', h: 'First microdrama', p: '“They humiliated the cleaner. She owns the company.” goes up on YouTube Shorts and passes 600k views in November (767k today). Viewers ask for Part 2 in the comments.'},
    {date: '30 Nov', h: 'First month', p: 'YouTube: 2.1M views in 28 days and 3.2k subscribers. Instagram: about 7k followers.'},
    {date: '12–13 Dec', h: 'The turning point', p: 'We switch to multi-part series with the finale on our own platform. The Emergency Date and The Homecoming come out; Homecoming Part 1 later passes 15M views on Instagram.'},
    {date: '13 Dec', h: 'Own platform goes live', p: 'buckswood.art launches with Stripe: episodes 1–3 free, the finale behind coins or Premium. Paying customers on day one.'},
    {date: '14 Dec', h: '238k followers', p: 'One day later Instagram is at 238k followers and a single episode has 5.4M views. TikTok and the iOS/Android app are started.'},
    {date: '15–17 Dec', h: 'Five series in three days', p: 'The Santa Suit, Last Chair, The Shoe Shine, The Tree Guy and The Coat Check: 30 episodes produced and released.'},
    {date: '16–17 Dec', h: 'Industry knocks', p: 'Talks with CapCut (ByteDance) and a US brand-integration agency. Buckswood is offered a place in the CapCut Creative Partner Program.'},
    {date: '21 Dec', h: '500K+ followers', p: 'Instagram passes 500k followers, three weeks after 7k. YouTube passes 40k subscribers. All of it organic, without paid ads.'},
    {date: '23 Dec', h: 'First call with Alibaba Cloud', p: 'Alibaba\'s Wan model is our main video model: most of our episodes since mid-December are generated with it. We would love to build on Wan and work more closely with the team behind it.'},
    {date: 'Jan 2027', h: 'Next: a third brand for the US', p: 'Under the Deep Sauce Labs roof, a third brand launches with its own site and a full focus on the US market.'}
  ],

  // 3 · Traction & numbers (public)
  kpis: [
    {v: '590k', l: 'Instagram followers', s: 'from ~7k on 30 Nov'},
    {v: '42.5k', l: 'YouTube subscribers', s: 'from 3.2k on 30 Nov'},
    {v: '116M', l: 'views on 82 Reels', s: 'all Reels on our Instagram profile'},
    {v: '15M+', l: 'views on a single episode', s: 'The Homecoming, Part 1 (Instagram)'}
  ],
  engagement: [
    {v: '$0', l: 'spent on ads: 100% organic reach'},
    {v: '308k', l: 'likes on The Homecoming, Part 1'},
    {v: '7.3k', l: 'comments on The Homecoming, Part 1'},
    {v: '4', l: 'platforms: Instagram, YouTube, TikTok, Facebook'}
  ],
  // Sister studio: always shown separately, never added to the Buckswood numbers.
  sister: {
    lead: 'Buckswood and Badaboom are one team under the roof of Deep Sauce Labs. Badaboom tells microdramas the same way, on its own channels, and we share tooling, production and know-how. In January a third brand follows, with its own site and a full US focus.',
    kpis: [
      {v: '919k', l: 'Facebook followers', s: 'Badaboom Studio'},
      {v: '440k', l: 'Instagram followers', s: '@badaboom.studios'},
      {v: '40.6k', l: 'YouTube subscribers', s: '@badaboom-studios'},
      {v: '127M+', l: 'views on 53 Reels', s: 'all Reels on its Instagram profile'}
    ],
    cards: [
      {h: 'Same format, own platform', p: '19 series with 106 episodes on badaboom-studios.com. Like Buckswood: the first three episodes free, every further episode 30 coins, or Premium.'},
      {h: 'Two audiences, one playbook', p: 'Badaboom is strongest on Facebook, Buckswood on Instagram and YouTube. A story pattern that works on one side can be tested on the other within days.'},
      {h: 'Shared tools and know-how', p: 'Both studios use the same production tooling and share what we learn about stories, hooks and paywalls. For brand partners this means reach on both audiences.'}
    ],
    links: {
      website: 'https://badaboom-studios.com',
      instagram: 'https://www.instagram.com/badaboom.studios/',
      facebook: 'https://www.facebook.com/profile.php?id=61597433528627',
      youtube: 'https://www.youtube.com/@badaboom-studios'
    }
  },
  // Instagram is our main audience; age and gender are only available from YouTube Studio so far.
  demographics: {
    note: 'US share from Instagram Insights (@buckswoodstudios); age and gender from YouTube Studio, 28 days to 2 Dec 2026',
    rows: [
      {l: 'US (Instagram)', v: 70, t: '70%+'},
      {l: 'Male (YouTube)', v: 56}, {l: 'Age 55+ (YouTube)', v: 81}, {l: 'Age 65+ (YouTube)', v: 61}
    ],
    text: 'Mostly American, male-leaning and older: an audience that advertisers find hard to reach on social video, and one that pays to see how the story ends.'
  },

  // 4 · Business model
  revenue: [
    {h: 'Brand partnerships', now: 'In talks', p: 'Products written into the story instead of pre-roll ads: the brand becomes part of the scene the audience waits for.'},
    {h: 'Subscriptions', now: 'Live', p: 'Buckswood Premium: €4.99/month or €39.99/year. Every episode of every story, no ads.'},
    {h: 'Pay per episode', now: 'Live', p: 'Episodes 1–3 are free. Every further episode costs 30 coins (about $0.30): $2.99 buys 300 coins, enough for 10 episodes. One tap from the Reel to Part 4.'},
    {h: 'Advertising', now: 'Live', p: 'Display and video ads for free viewers on buckswood.art. Platform revenue programs on YouTube and Facebook come next.'},
    {h: 'Commissioned series', now: 'Offers out', p: 'Microdramas made for companies and agencies, delivered in 9:16 and 16:9 with commercial rights. First offers are with clients.'},
    {h: 'Distribution & licensing', now: 'Next', p: 'iOS and Android app, non-exclusive licensing of the back catalogue, localised versions for new markets.'}
  ],
  funnel: [
    {h: 'Free on social', p: 'Parts 1–3 on Instagram, YouTube, TikTok and Facebook.'},
    {h: 'Tap “Part 4”', p: 'Link in the Reel and bio leads straight to the next episode.'},
    {h: 'Pay to finish', p: '30 coins per episode, or Premium for everything.'},
    {h: 'Stay for the next story', p: 'A new series every few days keeps subscribers.'}
  ],
  // Coin packs as sold on buckswood.art (assets/catalog.js: PACKS, EP_COINS = 30)
  coins: [
    {price: '$2.99', coins: '300 coins', eps: '10 episodes'},
    {price: '$6.99', coins: '800 coins (+15%)', eps: '26 episodes'},
    {price: '$14.99', coins: '1,950 coins (+30%)', eps: '65 episodes'},
    {price: '€4.99 / month', coins: 'Premium', eps: 'every episode, no ads'}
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
    {h: 'More platforms', p: 'TikTok started 14 Dec with 56 episodes scheduled into January; Facebook Reels and the phone apps follow.'},
    {h: 'More markets', p: 'Localised voices and subtitles for Spanish, Portuguese and German-speaking audiences.'},
    {h: 'More per viewer', p: 'Yearly plans, bundles and brand integrations raise revenue per fan without more ads.'}
  ],
  milestones: [
    'iOS and Android app in the stores',
    'First branded series with a consumer brand',
    'Activate our place in the CapCut Creative Partner Program',
    'First 16:9 cinematic short film series',
    'Localised versions of the best-performing series'
  ],

  // 6 · Vision
  vision: {
    lead: 'Buckswood is building an AI-driven entertainment studio, not a feed of automated shorts.',
    pillars: [
      {h: 'Vertical series', p: 'The engine we have today: fast, binge-able stories with a built-in path to payment.'},
      {h: 'Cinematic long form', p: '16:9 short films and longer episodes with the same faces, sets and craft.'},
      {h: 'Brand worlds', p: 'Integrations that feel like story, not advertising, produced at the speed of a social campaign.'},
      {h: 'Our own tools', p: 'A production suite from script to storyboard, set design, edit and sound, built in-house and used every day.'}
    ],
    network: 'The creative and production network behind this is already in place: writers, directors, editors, a second studio, and creator programs with the AI tools we use.'
  },

  // Partners we are looking for (slide before the closing)
  partners: [
    {h: 'Sales partners for new markets', p: 'Additional sales and representation partners who take our series and brand formats into markets beyond our current reach.'},
    {h: 'Legacy entertainment studios', p: 'Established studios and networks who want to bring their stories, IP and audiences into short-form series with us.'},
    {h: 'Production & post-production', p: 'Production and post-production partners, including VFX, who add capacity and craft as we release more series in more formats.'}
  ],

  // 7 · Closing
  closing: {
    h: 'From 7K to 500K+ followers in three weeks. 100% organic.',
    cta: 'See the content for yourself: watch our series on Instagram, YouTube and Facebook.',
    p: 'Deep Sauce Labs brings Buckswood, Badaboom and a third US brand under one roof. We have the audience, the pipeline and paying customers. Next is scale: more stories, more platforms, and partners who want to be part of them.',
    asks: ['Brand partnerships and product integrations', 'Distribution and platform partnerships', 'Commissioned series for companies and agencies', 'Strategic investment to scale production']
  }
};
