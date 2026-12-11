// Build-time pages that load without the 3D terminal: the home page (/), the old Quick view
// address (/quick/, now a redirect) and articles (/notes/…). build.mjs imports this file with
// Node's TypeScript support and writes the HTML.
import type { Project } from './projects.ts';

const SITE = 'https://normanlinn.github.io/';
const EMAIL = 'mrzawlinnaing1001@gmail.com';
const LINKEDIN = 'https://www.linkedin.com/in/zawlinnaing';
const GITHUB = 'https://github.com/normanlinn';
const external = 'target="_blank" rel="noopener noreferrer"';

export const skills = [
  'TypeScript',
  'JavaScript',
  'React',
  'Next.js',
  'Three.js',
  'HTML & CSS',
  'Framer Motion',
  'Supabase',
  'Cloudflare Workers',
  'Git & GitHub',
  'Figma',
  'Accessibility',
];

type Page = {
  /** Path from the site root, e.g. "notes/laxcommute/" ("" for the home page). */
  path: string;
  title: string;
  description: string;
  /** Path from this page back to the site root, e.g. "../" ("" for the home page). */
  root: string;
  body: string;
  jsonLd: object;
  /** Open Graph type: "website" (default) or "article" with its publish date. */
  article?: { published: string; modified?: string };
};

const SOCIAL_IMAGE = SITE + 'assets/social-terminal.png';
const SOCIAL_ALT = 'Zaw Lin Naing, software developer in Los Angeles. From aviation to software.';
const escapeAttr = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** The <head> shared by every plain page: security policy, SEO, social cards and structured data. */
function documentHead(page: Page, assets: { css: string; js: string; preload: string[] }): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; upgrade-insecure-requests">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${escapeAttr(page.description)}">
<meta name="author" content="Zaw Lin Naing">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="theme-color" content="#09090b">
<meta name="color-scheme" content="dark">
<meta name="google-site-verification" content="OwUtsUp5i8lwEPnS8bTrKr-U6yfh3j8ZraEJ9jG6bfM">
<link rel="canonical" href="${SITE}${page.path}">
<meta property="og:type" content="${page.article ? 'article' : 'website'}">
<meta property="og:site_name" content="Zaw Lin Naing">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${escapeAttr(page.title)}">
<meta property="og:description" content="${escapeAttr(page.description)}">
<meta property="og:url" content="${SITE}${page.path}">
<meta property="og:image" content="${SOCIAL_IMAGE}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${SOCIAL_ALT}">
${
  page.article
    ? `<meta property="article:author" content="${SITE}">
<meta property="article:published_time" content="${page.article.published}">
<meta property="article:modified_time" content="${page.article.modified ?? page.article.published}">
`
    : ''
}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeAttr(page.title)}">
<meta name="twitter:description" content="${escapeAttr(page.description)}">
<meta name="twitter:image" content="${SOCIAL_IMAGE}">
<meta name="twitter:image:alt" content="${SOCIAL_ALT}">
<link rel="icon" href="${page.root}assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${page.root}assets/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${page.root}assets/apple-touch-icon.png">
<link rel="manifest" href="${page.root}site.webmanifest">
<link rel="sitemap" type="application/xml" href="${page.root}sitemap.xml">
<link rel="alternate" type="text/markdown" title="About Zaw Lin Naing, for AI assistants" href="${page.root}llms.txt">
<link rel="me" href="${GITHUB}">
<link rel="me" href="${LINKEDIN}">
${assets.preload.map(font => `<link rel="preload" href="${page.root}assets/${font}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${page.root}${assets.css}">
<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>
<script src="${page.root}${assets.js}" defer></script>
</head>`;
}

/** Document shell for articles (the home page has its own departures-board layout). */
export function pageShell(page: Page): string {
  const home = page.root || './';
  return `${documentHead(page, { css: 'home.css', js: 'home.js', preload: ['instrument-sans.woff2'] })}
<body>
<div class="spotlight" aria-hidden="true"></div>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="logo" href="${home}" aria-label="Zaw Lin Naing, home">zaw<span>.</span></a>
  <nav class="pill-nav" aria-label="Pages">
    <a class="nav-optional" href="${home}#work">Work</a>
    <a class="nav-optional" href="${page.root}notes/laxcommute/">Writing</a>
    <a class="nav-optional" href="${home}#contact">Contact</a>
    <a class="nav-tour" href="${page.root}terminal/">3D tour <span aria-hidden="true">↗</span></a>
  </nav>
</header>
<main id="main">
${page.body}
</main>
<footer class="site-footer"><span>© 2026 Zaw Lin Naing · Los Angeles</span><span><a href="${page.root}terminal/">Take the 3D airport tour</a> · <a href="${GITHUB}" ${external}>GitHub</a> · <a href="${LINKEDIN}" ${external}>LinkedIn</a></span></footer>
</body>
</html>
`;
}

function personJsonLd(projects: Project[]) {
  return {
    '@type': 'Person',
    '@id': SITE + '#person',
    name: 'Zaw Lin Naing',
    alternateName: 'Norman Linn',
    jobTitle: 'Software developer',
    description:
      'Software developer in Los Angeles building TypeScript web apps, with a background in aviation customer service at LAX.',
    url: SITE,
    email: 'mailto:' + EMAIL,
    image: SITE + 'assets/zaw-id-upright.webp',
    homeLocation: { '@type': 'Place', name: 'Los Angeles, California' },
    affiliation: { '@type': 'CollegeOrUniversity', name: 'El Camino College' },
    knowsAbout: skills,
    sameAs: [GITHUB, LINKEDIN],
    workExample: projects.map(p => ({ '@id': p.url })),
  };
}

/** Each project as the schema.org type that fits it best, credited to the person. */
const projectTypes: Record<Project['id'], object> = {
  lax: { '@type': 'WebApplication', applicationCategory: 'TravelApplication', operatingSystem: 'Any (web browser)' },
  yay: { '@type': 'VideoGame', gamePlatform: 'Web browser', playMode: 'MultiPlayer' },
  tea: { '@type': 'WebSite' },
  calc: { '@type': 'WebApplication', applicationCategory: 'EducationalApplication', operatingSystem: 'Any (web browser)' },
};

function projectsJsonLd(projects: Project[]) {
  return {
    '@type': 'ItemList',
    '@id': SITE + '#work',
    name: 'Projects by Zaw Lin Naing',
    itemListElement: projects.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        ...projectTypes[p.id],
        '@id': p.url,
        name: p.name,
        url: p.url,
        description: p.summary,
        image: SITE + 'assets/' + p.image,
        keywords: p.stack.join(', '),
        creator: { '@id': SITE + '#person' },
        ...(p.source ? { codeRepository: p.source } : {}),
      },
    })),
  };
}

export function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    '@id': SITE + '#website',
    url: SITE,
    name: 'Zaw Lin Naing',
    alternateName: ['Norman Linn', 'Zaw Lin Naing portfolio'],
    inLanguage: 'en',
    publisher: { '@id': SITE + '#person' },
  };
}

/** Departures-board extras for each project: a flight time, seat and a two-stop route. */
const boarding: Record<
  Project['id'],
  { time: string; seat: string; dest: string; route: [string, string, string, string] }
> = {
  lax: {
    time: '09:42',
    seat: '1A',
    dest: 'Live shuttle arrivals for LAX staff',
    route: ['LOT', 'Employee', 'TBIT', 'Terminals'],
  },
  yay: {
    time: '21:15',
    seat: '2C',
    dest: 'A Yangon night fair in your browser',
    route: ['LAX', 'Los Angeles', 'RGN', 'Yangon'],
  },
  tea: {
    time: '11:30',
    seat: '3F',
    dest: 'A Westwood tea shop, online',
    route: ['CART', 'Customer', 'WWD', 'Westwood'],
  },
  calc: {
    time: '14:05',
    seat: '4B',
    dest: 'Math 190, made draggable',
    route: ['§2.8', 'Start', '§5.5', 'Final'],
  },
};

const plane = `<svg class="plane" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>`;
const barcode = `<span class="barcode" aria-hidden="true"></span>`;

const departureRow = (p: Project, i: number) => {
  const b = boarding[p.id];
  return `
      <a class="dep-row" href="#case-${p.id}" data-clip="assets/${p.clip}">
        <span class="dep-time">${b.time}</span>
        <span class="dep-flight">${p.name}<small>ZL 04${i + 2} · ${p.kind}</small></span>
        <span class="dep-dest">${b.dest}</span>
        <span class="dep-gate">${p.gate}</span>
        <span class="dep-status"><span class="badge live">Live</span></span>
        <span class="dep-arrow" aria-hidden="true">→</span>
      </a>`;
};

const boardingPass = (p: Project) => {
  const b = boarding[p.id];
  const [from, fromName, to, toName] = b.route;
  const sections: [string, string][] = [
    ['The problem', p.problem],
    ['What I built', p.built],
    ['The hard part', p.hardest],
  ];
  return `
  <article class="pass reveal" id="case-${p.id}" aria-labelledby="case-${p.id}-title">
    <div class="pass-main">
      <div class="pass-top">
        <div>
          <h3 id="case-${p.id}-title">${p.name}</h3>
          <p class="pass-kind">${p.kind}</p>
        </div>
        <div class="route" aria-hidden="true">
          <span><b>${from}</b>${fromName}</span><i></i>${plane}<i></i><span><b>${to}</b>${toName}</span>
        </div>
      </div>
      <p class="pass-summary">${p.summary}</p>
      <div class="pass-media">
        <video class="pass-clip" src="assets/${p.clip}" poster="assets/${p.image}" muted loop playsinline preload="none" aria-label="${p.name} in use"></video>
      </div>
      <div class="pass-tabs" data-tabs>
        <div class="tablist" role="tablist" aria-label="${p.name} case study" hidden>
          ${sections.map(([title], i) => `<button type="button" role="tab" id="tab-${p.id}-${i}" aria-controls="panel-${p.id}-${i}">${title}</button>`).join('')}
        </div>
        ${sections
          .map(
            ([title, text], i) =>
              `<section class="pass-panel" role="tabpanel" id="panel-${p.id}-${i}" aria-labelledby="tab-${p.id}-${i}"><h4>${title}</h4><p>${text}</p></section>`,
          )
          .join('\n        ')}
      </div>
    </div>
    <aside class="pass-stub" aria-label="${p.name} details">
      <div class="field"><span>Gate · Seat</span><b class="gate-seat">${p.gate} · ${b.seat}</b></div>
      <div class="field"><span>Highlights</span><ul>${p.results.map(r => `<li>${r}</li>`).join('')}</ul></div>
      <div class="field"><span>Built with</span><ul class="chips">${p.stack.map(s => `<li>${s}</li>`).join('')}</ul></div>
      <div class="stub-links">
        <a class="stub-go" href="${p.url}" ${external}>Visit live site <span aria-hidden="true">↗</span></a>
        ${p.source ? `<a href="${p.source}" ${external}>View source <span aria-hidden="true">↗</span></a>` : ''}
      </div>
      ${barcode}
    </aside>
  </article>`;
};

export function renderHome(projects: Project[]): string {
  const tags = skills.map(s => `<li>${s}</li>`).join('');
  const body = `
<div class="progress" aria-hidden="true"><span></span>${plane}</div>
<div class="runway" aria-hidden="true"></div>
<canvas class="sky" aria-hidden="true"></canvas>
<div class="spotlight" aria-hidden="true"></div>
<a class="skip" href="#main">Skip to content</a>

<header class="nav">
  <div class="wrap nav-inner">
    <a class="logo" href="./" aria-label="Zaw Lin Naing, home">zaw<span>.</span> <b>LAX</b></a>
    <p class="clock" aria-label="Local time in Los Angeles">Los Angeles <time id="clock">--:--</time></p>
    <nav aria-label="Pages">
      <a href="#work" data-spy>Work</a>
      <a class="nav-optional" href="#about" data-spy>About</a>
      <a class="nav-optional" href="notes/laxcommute/">Writing</a>
      <a href="terminal/">3D tour <span aria-hidden="true">↗</span></a>
      <a class="nav-cta" href="#contact" data-spy>Contact</a>
    </nav>
  </div>
</header>

<main id="main">
<section class="wrap hero" aria-labelledby="intro">
  <p class="status"><img src="assets/zaw-id-upright.webp" alt="" width="650" height="589"><span class="dot" aria-hidden="true"></span>Now boarding · open to remote &amp; part-time work</p>
  <h1 id="intro" class="board" aria-label="I build web apps people actually use.">
    <span class="board-row" data-text="I BUILD WEB APPS" aria-hidden="true">I build web apps</span>
    <span class="board-row accent" data-text="PEOPLE ACTUALLY" aria-hidden="true">people actually</span>
    <span class="board-row accent" data-text="USE." aria-hidden="true">use.</span>
  </h1>
  <div class="hero-sub">
    <p class="lede">I’m <strong>Zaw Lin Naing</strong>, a TypeScript developer in Los Angeles. I used to help travellers at <strong>LAX</strong>; now I build things for them, from a live shuttle tracker to a multiplayer <em>3D night fair</em>.</p>
    <div class="actions">
      <a class="btn btn-primary" href="mailto:${EMAIL}">Email me <span aria-hidden="true">→</span></a>
      <a class="btn" href="assets/zaw-lin-naing-resume.pdf" target="_blank" rel="noopener">Résumé</a>
      <a class="btn" href="${GITHUB}" ${external}>GitHub</a>
      <a class="btn" href="${LINKEDIN}" ${external}>LinkedIn</a>
    </div>
  </div>
  <dl class="stats">
    <div><dt>Apps shipped &amp; live</dt><dd data-count="${projects.length}">${projects.length}</dd></div>
    <div><dt>Tests on LAXCommute</dt><dd data-count="192">192</dd></div>
    <div><dt>Languages supported</dt><dd data-count="3">3</dd></div>
    <div><dt>Players per 3D fair</dt><dd data-count="12">12</dd></div>
  </dl>
</section>

<section class="wrap flightpath" id="route" aria-labelledby="route-title">
  <div class="fp-copy reveal">
    <p class="eyebrow">Flight path</p>
    <h2 id="route-title">RGN → ZRH → LAX. <em>Now shipping code.</em></h2>
    <p class="fp-lede">Yangon, Zurich, then Los Angeles, where years of helping travellers at LAX turned into building the tools they needed.</p>
    <ol class="legs">
      <li><button type="button" data-cursor="Fly" data-city="RGN"><span class="leg-code">RGN</span><span class="leg-text"><b>Yangon</b><small>Where it started · Yay Kyaw Nights</small></span></button></li>
      <li><button type="button" data-cursor="Fly" data-city="ZRH"><span class="leg-code">ZRH</span><span class="leg-text"><b>Zurich</b><small>The connection</small></span></button></li>
      <li><button type="button" data-cursor="Fly" data-city="LAX"><span class="leg-code">LAX</span><span class="leg-text"><b>Los Angeles</b><small>Home base · LAXCommute &amp; Burman Tea</small></span></button></li>
    </ol>
  </div>
  <div class="globe-wrap" data-globe="globe.js">
    <canvas class="globe" role="img" aria-label="A 3D globe showing the route from Yangon to Zurich to Los Angeles. Drag to spin it."></canvas>
    <div class="globe-labels" aria-hidden="true"></div>
    <p class="globe-hint" aria-hidden="true">Drag to spin · pick a stop</p>
  </div>
</section>

<section class="wrap" id="work" aria-labelledby="work-title">
  <p class="eyebrow">Selected work</p>
  <h2 id="work-title">Departures. <em>Pick a gate.</em></h2>
  <div class="departures reveal">
    <div class="dep-top"><p class="dep-title">${plane} Departures</p><p class="dep-date" id="board-date">Terminal Zaw</p></div>
    <div class="dep-head" aria-hidden="true"><span>Time</span><span>Flight</span><span>Destination</span><span>Gate</span><span>Status</span><span></span></div>
    ${projects.map(departureRow).join('')}
      <a class="dep-row dep-open" href="#contact">
        <span class="dep-time">--:--</span>
        <span class="dep-flight">Your project<small>ZL 04${projects.length + 2} · To be scheduled</small></span>
        <span class="dep-dest">Wherever you need to go</span>
        <span class="dep-gate">E4${projects.length + 2}</span>
        <span class="dep-status"><span class="badge">Boarding</span></span>
        <span class="dep-arrow" aria-hidden="true">→</span>
      </a>
  </div>
</section>

<section class="wrap passes" aria-label="Case studies">
  ${projects.map(boardingPass).join('\n')}
</section>

<section aria-labelledby="kit-title">
  <div class="wrap"><p class="eyebrow">Carry-on</p><h2 id="kit-title">What’s in my <em>bag.</em></h2></div>
  <div class="marquee"><ul>${tags}</ul><ul aria-hidden="true">${tags}</ul></div>
</section>

<section class="wrap about" id="about" aria-labelledby="about-title">
  <div class="id-card reveal" aria-hidden="true">
    <p class="id-head"><span>Airport ID</span><span>LAX · Crew</span></p>
    <div class="id-body">
      <img src="assets/zaw-id-upright.webp" alt="Zaw Lin Naing" width="650" height="589" loading="lazy">
      <dl>
        <div><dt>Name</dt><dd>Zaw Lin Naing</dd></div>
        <div><dt>Role</dt><dd>Developer</dd></div>
        <div><dt>Base</dt><dd>Los Angeles, CA</dd></div>
        <div><dt>School</dt><dd>El Camino College</dd></div>
      </dl>
    </div>
    ${barcode}
  </div>
  <div class="about-copy reveal">
    <p class="eyebrow">About</p>
    <h2 id="about-title">Before code, I <em>worked the airport.</em></h2>
    <p>Airport work is full of <strong>changing plans and people who need a clear next step</strong>. That shapes how I build: notice the friction, keep the important things obvious, and keep improving. LAXCommute started from my own commute between an employee lot and the terminals.</p>
    <p>Now I study at <strong>El Camino College</strong> and ship apps that real coworkers, shop owners and classmates use.</p>
    <ol class="timeline">
      <li><b>LAX</b>Helping travellers</li>
      <li><b>El Camino</b>Studying</li>
      <li class="now"><b>Now</b>Shipping real apps</li>
    </ol>
  </div>
</section>

<section class="wrap" aria-labelledby="writing-title">
  <p class="eyebrow">Writing</p>
  <a class="note reveal" href="notes/laxcommute/">
    <span><span class="note-title" id="writing-title">How I built a live LAX shuttle tracker</span><span class="note-sub">From my own commute between an employee lot and the terminals to an app my coworkers use.</span></span>
    <span class="note-arrow" aria-hidden="true">→</span>
  </a>
</section>

<section class="wrap contact" id="contact" aria-labelledby="contact-title">
  <div class="final reveal">
    ${plane}
    <p class="eyebrow">Final call</p>
    <h2 id="contact-title">Have a project <em>in mind?</em></h2>
    <p>The quickest way to reach me is email. I usually reply within a day.</p>
    <div class="actions">
      <a class="btn btn-primary" href="mailto:${EMAIL}">Email me <span aria-hidden="true">→</span></a>
      <button class="copy" type="button" data-copy="${EMAIL}"><span>${EMAIL}</span><span class="copy-state" aria-live="polite">Copy</span></button>
      <a class="btn" href="terminal/">Take the 3D airport tour <span aria-hidden="true">↗</span></a>
    </div>
  </div>
</section>
</main>

<footer class="footer">
  <div class="wrap footer-inner">
    <span>© 2026 Zaw Lin Naing · Built in Los Angeles</span>
    <nav aria-label="Elsewhere"><a href="${GITHUB}" ${external}>GitHub</a><a href="${LINKEDIN}" ${external}>LinkedIn</a><a href="#main">Back to top ↑</a></nav>
  </div>
</footer>
<div class="peek" aria-hidden="true"><video muted loop playsinline preload="none"></video></div>`;
  const page: Page = {
    path: '',
    title: 'Zaw Lin Naing · TypeScript & React Developer in Los Angeles',
    description:
      'Zaw Lin Naing is a TypeScript and React developer in Los Angeles. See LAXCommute, Yay Kyaw Nights, Burman Tea and more, plus résumé and contact.',
    root: '',
    body,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        websiteJsonLd(),
        personJsonLd(projects),
        {
          '@type': 'ProfilePage',
          '@id': SITE + '#profile',
          url: SITE,
          name: 'Zaw Lin Naing · Software developer in Los Angeles',
          isPartOf: { '@id': SITE + '#website' },
          mainEntity: { '@id': SITE + '#person' },
          primaryImageOfPage: SOCIAL_IMAGE,
          dateModified: '2026-12-04',
        },
        projectsJsonLd(projects),
      ],
    },
  };
  return `${documentHead(page, {
    css: 'board.css',
    js: 'board.js',
    preload: ['instrument-sans.woff2', 'instrument-serif-italic.woff2'],
  })}
<body>
${body}
</body>
</html>
`;
}

/**
 * A page that forwards an old address (/quick/, /terminal.html) to its new one, so shared links
 * keep working. `to` is relative to the old page.
 */
export function renderRedirect(to: string): string {
  const target = to === '../' ? SITE : SITE + to;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Zaw Lin Naing</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${target}">
<meta http-equiv="refresh" content="0; url=${to}">
</head>
<body><p><a href="${to}">Continue to Zaw Lin Naing’s portfolio</a></p></body>
</html>
`;
}
