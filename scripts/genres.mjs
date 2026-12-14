// Genre landing pages (/genre/<slug>), built by scripts/build-seo.mjs.
// A series joins a genre when one of its tags (or its hook) matches `match`,
// so new series show up on the right pages without editing this file.
// `also` adds series by id when the tags don't say it.
// Copy is written for a US audience searching for short dramas on Google.
export const GENRES = [
  {
    slug: 'billionaire-drama',
    name: 'Billionaire Dramas',
    title: 'Billionaire Short Drama Series – Watch Free Online',
    description: 'Watch billionaire short dramas free: hidden billionaires, secret CEOs and millionaires everyone underestimated. Two-minute episodes, new series every week.',
    match: /billionaire|millionaire|investor|undercover boss|\bceo\b|owns the (company|whole)/i,
    intro: [
      'The cleaner who bought the company. The homeless man who owns the bank. The new guy in the warehouse who signs everyone\'s paychecks. Billionaire dramas are the heart of the short drama boom, and they all start the same way: someone with more money and power than anyone in the room gets treated like they have nothing.',
      'Every Buckswood billionaire drama is an original story told in two-minute vertical episodes, so you can finish a whole series on your lunch break. The first three episodes of every series are free to watch online, no app and no sign-up needed.'
    ],
    faq: [
      ['What is a billionaire short drama?', 'A billionaire short drama (or CEO drama) is a series of very short episodes, usually one to three minutes each, about a rich and powerful person hiding who they are. The fun is in the reveal: the people who looked down on them find out exactly who they were dealing with.'],
      ['Can I watch billionaire dramas for free?', 'Yes. On Buckswood the first three episodes of every series are free with a short ad. Later episodes cost a few coins each, or you can watch everything ad-free with Premium.'],
      ['Do I need an app?', 'No. Every series plays right here in your browser, on your phone or your computer.']
    ]
  },
  {
    slug: 'revenge-drama',
    name: 'Revenge Dramas',
    title: 'Revenge Short Drama Series – Watch Free Online',
    description: 'Watch revenge short dramas free: betrayal, karma and the moment the bully finds out who they messed with. Two-minute episodes, binge a whole series in minutes.',
    match: /revenge|karma|betrayal/i,
    intro: [
      'A husband serves divorce papers at their anniversary dinner. A bride\'s ex crashes the wedding in red. A mother-in-law seats the groom\'s mother next to the kitchen. In a revenge drama, every humiliation is a promise, and the payoff always comes.',
      'Buckswood revenge dramas are original two-minute episodes built for that satisfying moment when karma arrives. Start any series for free: the first three episodes of every story are free to watch online.'
    ],
    faq: [
      ['What is a revenge drama?', 'A revenge drama is a story about someone who is betrayed, mocked or written off, and who gets even. Short drama versions tell the whole arc in a handful of episodes that are only a couple of minutes long.'],
      ['Which revenge drama should I watch first?', 'Start with the series at the top of this page; they are sorted by how many people watched them this week.'],
      ['Are new revenge dramas coming?', 'Yes. Buckswood releases a new episode almost every day and a new series most weeks.']
    ]
  },
  {
    slug: 'hidden-identity-drama',
    name: 'Hidden Identity & Undercover Boss Dramas',
    title: 'Hidden Identity & Undercover Boss Short Dramas – Watch Free',
    description: 'Watch hidden identity short dramas free: undercover bosses, secret heirs and disguised owners who reveal who they really are. Two-minute episodes.',
    match: /hidden|secret identity|undercover/i,
    intro: [
      'Nobody in the room knows who she is. That one idea powers some of the most watched short dramas in the world: the undercover boss on the warehouse floor, the night nurse who outranks everyone, the classmate at the reunion who turns out to be the guest of honor.',
      'Buckswood hidden identity dramas are original series told in two-minute episodes. Watch the first three episodes of every series free online, and see how long it takes for the truth to come out.'
    ],
    faq: [
      ['What is a hidden identity drama?', 'It is a story where the main character hides their real status, like a CEO working undercover or an heiress pretending to be ordinary, while other characters treat them badly. The reveal is the turning point of the series.'],
      ['Is an undercover boss drama the same thing?', 'It is one of the most popular kinds: the owner of a company takes a job at the bottom to see how people are really treated.'],
      ['How long are the episodes?', 'Most episodes are between one and three minutes long, so a full series takes about fifteen minutes.']
    ]
  },
  {
    slug: 'romance-drama',
    name: 'Romance Dramas',
    title: 'Romance Short Drama Series – Watch Free Online',
    description: 'Watch romance short dramas free: forbidden love, mafia weddings, second chances and a stranger who changes everything. Two-minute episodes.',
    match: /romance|mafia|wedding|divorce/i,
    also: ['the-homecoming'],
    intro: [
      'A soldier comes home to propose and finds another man\'s ring on her finger. A loan officer takes a homeless stranger home for one night. A woman in a red dress walks into her ex\'s wedding and starts a war between two families. Romance dramas on Buckswood are about love that costs something.',
      'Every series is an original story told in two-minute vertical episodes. The first three episodes are free to watch online, so you can see if you are hooked before you commit.'
    ],
    faq: [
      ['What are romance short dramas?', 'They are romance stories told in very short episodes, often with a twist like a secret billionaire, a forbidden family feud or a love triangle.'],
      ['Where can I watch romance short dramas for free?', 'Right here. The first three episodes of every Buckswood series are free with a short ad, in your browser, with no app.'],
      ['Are these series in English?', 'Yes, every Buckswood series is made in English with English subtitles.']
    ]
  },
  {
    slug: 'family-drama',
    name: 'Family Dramas',
    title: 'Family Short Drama Series – Watch Free Online',
    description: 'Watch family short dramas free: in-laws, sisters, inheritance fights and divorce. Two-minute episodes about the people who should have known better.',
    match: /family|sisters|inheritance|divorce|wedding/i,
    intro: [
      'The sister who stayed home for twelve years while her sister got famous on her recipe. The mother-in-law who planned the wedding to humiliate the other family. Family dramas hit hardest because the people doing the damage are the ones who were supposed to love you.',
      'Buckswood family dramas are original short drama series in two-minute episodes. Watch the first three episodes of every series free online.'
    ],
    faq: [
      ['What is a family short drama?', 'It is a short series about conflict inside a family: inheritance, in-laws, siblings, marriage and divorce, usually with a big reveal or a turn of fate.'],
      ['Can I watch the whole series free?', 'The first three episodes of every series are free. Later episodes cost coins, or Premium unlocks everything without ads.'],
      ['How often are new episodes released?', 'Buckswood releases new episodes almost every day.']
    ]
  }
];

export const seriesInGenre = (g, s) =>
  (g.also || []).includes(s.id) || g.match.test(s.tags.join(' | ')) || g.match.test(s.hook);
