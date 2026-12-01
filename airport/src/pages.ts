// Build-time pages that load without the 3D terminal: the home page (/), the old Quick view
// address (/quick/, now a redirect) and articles (/notes/…). build.mjs imports this file with
// Node's TypeScript support and writes the HTML.
import type { Project } from './projects.ts';
import { caseStudyMarkup } from './case-study.ts';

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
};

/** Shared document shell for the home page and articles. */
export function pageShell(page: Page): string {
  const home = page.root || './';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; upgrade-insecure-requests">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.description}">
<meta name="author" content="Zaw Lin Naing">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="theme-color" content="#09090b">
<meta name="color-scheme" content="dark">
<link rel="canonical" href="${SITE}${page.path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Zaw Lin Naing">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${SITE}${page.path}">
<meta property="og:image" content="${SITE}assets/social-terminal.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${page.root}assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${page.root}assets/instrument-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${page.root}home.css">
<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>
<script src="${page.root}home.js" defer></script>
</head>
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
    url: SITE,
    email: 'mailto:' + EMAIL,
    image: SITE + 'assets/zaw-id-upright.webp',
    homeLocation: { '@type': 'Place', name: 'Los Angeles, California' },
    affiliation: { '@type': 'CollegeOrUniversity', name: 'El Camino College' },
    knowsAbout: skills,
    sameAs: [GITHUB, LINKEDIN],
    workExample: projects.map(p => ({
      '@type': 'CreativeWork',
      name: p.name,
      url: p.url,
      description: p.summary,
    })),
  };
}

const tile = (p: Project, size: string) => `
    <a class="tile tile-project ${size} reveal" href="#case-${p.id}">
      <video class="tile-clip" src="assets/${p.clip}" poster="assets/${p.image}" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
      <span class="tile-arrow" aria-hidden="true">→</span>
      <span class="tile-caption"><strong>${p.name}</strong><span>${p.kind}</span></span>
    </a>`;

export function renderHome(projects: Project[]): string {
  const [lax, yay, tea, calc] = projects;
  const chips = skills.map(s => `<li>${s}</li>`).join('');
  const body = `
<section class="hero" aria-labelledby="intro">
  <div class="hero-me">
    <img class="avatar" src="assets/zaw-id-upright.webp" alt="Zaw Lin Naing" width="650" height="589">
    <p class="available"><span aria-hidden="true"></span>Available for remote or part-time work</p>
  </div>
  <h1 id="intro">I build web apps <span>people actually use.</span></h1>
  <p class="lead">I’m Zaw Lin Naing, a TypeScript developer in Los Angeles. I used to help travellers at LAX; now I build things for them, from a live shuttle tracker to a multiplayer 3D night fair.</p>
  <div class="actions">
    <a class="btn btn-primary" href="mailto:${EMAIL}">Email me</a>
    <a class="btn" href="assets/zaw-lin-naing-resume.pdf" target="_blank" rel="noopener">Résumé</a>
    <a class="btn" href="${GITHUB}" ${external}>GitHub</a>
    <a class="btn" href="${LINKEDIN}" ${external}>LinkedIn</a>
  </div>
</section>

<section class="bento" id="work" aria-label="Selected work">
  ${tile(lax, 'tile-lax')}
  ${tile(yay, 'tile-yay')}
  <a class="tile tile-place reveal" href="#about"><img class="tile-photo" src="assets/zaw-id-upright.webp" alt="" width="650" height="589" loading="lazy"><span class="tile-me"><span class="tile-label">Hi, I’m Zaw</span><span class="tile-big">Los Angeles</span></span></a>
  ${tile(tea, 'tile-tea')}
  ${tile(calc, 'tile-calc')}
  <div class="tile tile-stack reveal"><span class="tile-label">Toolkit</span>
    <div class="marquee"><ul>${chips}</ul><ul aria-hidden="true">${chips}</ul></div></div>
  <a class="tile tile-writing reveal" href="notes/laxcommute/"><span class="tile-label">Writing</span><span class="tile-mid">How I built a live LAX shuttle tracker →</span></a>
  <a class="tile tile-mail reveal" href="mailto:${EMAIL}"><span class="tile-label">Say hi</span><span class="tile-big">Email →</span></a>
</section>

<section class="cases" aria-labelledby="cases-title">
  <h2 class="section-title reveal" id="cases-title">Selected work</h2>
  ${projects.map(p => caseStudyMarkup(p, 'assets/', 3).replace('class="case-study"', 'class="case-study reveal"')).join('\n')}
</section>

<section class="about reveal" id="about" aria-labelledby="about-title">
  <img src="assets/zaw-id-upright.webp" alt="Zaw Lin Naing" width="650" height="589" loading="lazy">
  <div>
    <h2 class="section-title" id="about-title">Before code, I worked the airport.</h2>
    <p>Airport work is full of changing plans and people who need a clear next step. That shapes how I build: notice the friction, keep the important things obvious, and keep improving. LAXCommute started from my own commute between an employee lot and the terminals.</p>
    <p>Now I study at El Camino College and ship apps that real coworkers, shop owners and classmates use.</p>
  </div>
</section>

<section class="contact reveal" id="contact" aria-labelledby="contact-title">
  <h2 class="section-title" id="contact-title">Have a project in mind?</h2>
  <p>The quickest way to reach me is email. I usually reply within a day.</p>
  <p class="contact-email"><a href="mailto:${EMAIL}">${EMAIL}</a></p>
  <div class="actions"><a class="btn btn-primary" href="mailto:${EMAIL}">Email me</a><a class="btn" href="terminal/">Take the 3D airport tour</a></div>
</section>`;
  return pageShell({
    path: '',
    title: 'Zaw Lin Naing · Software developer in Los Angeles',
    description:
      'Zaw Lin Naing, a TypeScript developer in Los Angeles: case studies for LAXCommute, Yay Kyaw Nights, Burman Tea and Derivatives Field Guide, plus résumé and contact.',
    root: '',
    body,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        personJsonLd(projects),
        {
          '@type': 'ProfilePage',
          url: SITE,
          name: 'Zaw Lin Naing · Software developer',
          mainEntity: { '@id': SITE + '#person' },
        },
      ],
    },
  });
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
