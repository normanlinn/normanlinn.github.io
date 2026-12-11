// Script for the departures-board home page: the split-flap headline, LA clock, scroll progress,
// reveals, case-study tabs, hover previews on the board, clips that play only on screen, and the
// copy-email button. Without this script the page still reads top to bottom with every section
// open. Visitors who ask for reduced motion get the finished page with nothing moving.
import { animate, inView, stagger } from 'motion';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;

function splitFlapHeadline() {
  const glyphs = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ.,-';
  document.querySelectorAll<HTMLElement>('.board-row').forEach((row, r) => {
    const text = row.dataset.text ?? '';
    row.textContent = '';
    [...text].forEach((ch, i) => {
      const flap = document.createElement('span');
      flap.className = ch === ' ' ? 'flap space' : 'flap';
      flap.textContent = reduced ? ch : ' ';
      row.append(flap);
      if (reduced || ch === ' ') return;
      const target = Math.max(0, glyphs.indexOf(ch));
      const steps = 6 + Math.floor(Math.random() * 10) + i;
      let n = 0;
      const spin = () => {
        n++;
        flap.textContent = n >= steps ? ch : glyphs[(target + n * 7) % glyphs.length];
        flap.classList.remove('tick');
        void flap.offsetWidth;
        flap.classList.add('tick');
        if (n < steps) setTimeout(spin, 55);
      };
      setTimeout(spin, 250 + r * 320);
    });
  });
}

function losAngelesClock() {
  const clock = document.getElementById('clock');
  const date = document.getElementById('board-date');
  const zone = { timeZone: 'America/Los_Angeles' } as const;
  const tick = () => {
    if (clock)
      clock.textContent = new Date().toLocaleTimeString('en-US', {
        ...zone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
  };
  tick();
  setInterval(tick, 15_000);
  if (date)
    date.textContent =
      'Terminal Zaw · ' +
      new Date().toLocaleDateString('en-US', { ...zone, weekday: 'short', month: 'short', day: 'numeric' });
}

function scrollProgress() {
  const bar = document.querySelector<HTMLElement>('.progress');
  if (!bar) return;
  let frame = 0;
  const update = () => {
    const max = root.scrollHeight - innerHeight;
    bar.style.setProperty('--p', String(max > 0 ? Math.min(1, scrollY / max) : 0));
  };
  addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    },
    { passive: true },
  );
  update();
}

function navSpy() {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-spy]')];
  const targets = links
    .map(a => document.querySelector<HTMLElement>(a.hash))
    .filter(Boolean) as HTMLElement[];
  const observer = new IntersectionObserver(
    entries => {
      for (const entry of entries)
        if (entry.isIntersecting)
          links.forEach(a => a.classList.toggle('active', a.hash === '#' + entry.target.id));
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  targets.forEach(t => observer.observe(t));
}

function countUp(el: HTMLElement) {
  const end = Number(el.dataset.count);
  const start = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / 1200);
    el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function revealOnScroll() {
  if (reduced || !('IntersectionObserver' in window)) return;
  root.classList.add('motion');
  const observer = new IntersectionObserver(
    entries => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  );
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

  const stats = document.querySelector('.stats');
  if (stats) {
    stats.querySelectorAll<HTMLElement>('[data-count]').forEach(el => (el.textContent = '0'));
    const counter = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      stats.querySelectorAll<HTMLElement>('[data-count]').forEach(countUp);
      counter.disconnect();
    });
    counter.observe(stats);
  }
}

function playClipsOnScreen() {
  const clips = document.querySelectorAll<HTMLVideoElement>('video.pass-clip');
  if (reduced) {
    clips.forEach(video => (video.controls = true));
    return;
  }
  const observer = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) {
          video.preload = 'auto';
          video.play().catch(() => (video.controls = true));
        } else video.pause();
      }
    },
    { threshold: 0.35 },
  );
  clips.forEach(video => observer.observe(video));
}

function boardPreviews() {
  const peek = document.querySelector<HTMLElement>('.peek');
  const video = peek?.querySelector('video');
  if (!peek || !video || !finePointer || reduced) return;
  document.querySelectorAll<HTMLElement>('.dep-row[data-clip]').forEach(row => {
    row.addEventListener('pointerenter', () => {
      const src = new URL(row.dataset.clip!, location.href).href;
      if (video.src !== src) video.src = src;
      video.play().catch(() => {});
      peek.classList.add('on');
    });
    row.addEventListener('pointerleave', () => {
      peek.classList.remove('on');
      video.pause();
    });
    row.addEventListener('pointermove', event => {
      peek.style.left = Math.min(event.clientX + 24, innerWidth - 340) + 'px';
      peek.style.top = Math.max(76, Math.min(event.clientY - 100, innerHeight - 220)) + 'px';
    });
  });
}

function caseTabs() {
  document.querySelectorAll<HTMLElement>('[data-tabs]').forEach(group => {
    const list = group.querySelector<HTMLElement>('[role=tablist]');
    const tabs = [...group.querySelectorAll<HTMLButtonElement>('[role=tab]')];
    const panels = [...group.querySelectorAll<HTMLElement>('[role=tabpanel]')];
    if (!list || !tabs.length) return;
    list.hidden = false;
    group.classList.add('tabs-on');
    // A pill that springs to the selected tab (Motion), instead of the colour jumping across.
    const ink = document.createElement('span');
    ink.className = 'tab-ink';
    ink.setAttribute('aria-hidden', 'true');
    list.prepend(ink);
    list.classList.add('has-ink');
    let first = true;
    const select = (index: number) => {
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
        panels[i].hidden = i !== index;
      });
      const tab = tabs[index];
      const target = { x: tab.offsetLeft, width: tab.offsetWidth };
      if (first || reduced)
        Object.assign(ink.style, { transform: `translateX(${target.x}px)`, width: target.width + 'px' });
      else animate(ink, target, { type: 'spring', stiffness: 380, damping: 30 });
      first = false;
      if (!reduced)
        animate(
          panels[index],
          { opacity: [0, 1], y: [8, 0] },
          { type: 'spring', stiffness: 260, damping: 24 },
        );
    };
    addEventListener('resize', () => {
      const tab = tabs.find(t => t.getAttribute('aria-selected') === 'true');
      if (tab)
        Object.assign(ink.style, {
          transform: `translateX(${tab.offsetLeft}px)`,
          width: tab.offsetWidth + 'px',
        });
    });
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', event => {
        const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: tabs.length - 1 };
        if (!(event.key in keys)) return;
        event.preventDefault();
        const next = (i + keys[event.key]) % tabs.length;
        select(next);
        tabs[next].focus();
      });
    });
    select(0);
  });
}

function followPointer() {
  const spotlight = document.querySelector<HTMLElement>('.spotlight');
  if (!spotlight || reduced || !finePointer) return;
  let frame = 0;
  addEventListener('pointermove', event => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      spotlight.style.setProperty('--x', event.clientX + 'px');
      spotlight.style.setProperty('--y', event.clientY + 'px');
    });
  });
}

function copyEmail() {
  document.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach(button => {
    const state = button.querySelector('.copy-state');
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy!);
        if (state) state.textContent = 'Copied ✓';
      } catch {
        location.href = 'mailto:' + button.dataset.copy;
      }
      setTimeout(() => state && (state.textContent = 'Copy'), 2000);
    });
  });
}

// Shared pointer state: the sky draws a contrail behind it and the cursor reads its heading.
const pointer = { x: -999, y: -999, seen: false, trail: [] as { x: number; y: number; t: number }[] };
if (finePointer)
  addEventListener(
    'pointermove',
    event => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.seen = true;
      pointer.trail.push({ x: pointer.x, y: pointer.y, t: performance.now() });
      if (pointer.trail.length > 40) pointer.trail.shift();
    },
    { passive: true },
  );

// The background: a radar scope over LAX, routes to other airports with flights moving along
// them, and lines of code and ATC chatter drifting upward. Drawn on one canvas; it stops when the
// tab is hidden and is a single still frame for visitors who ask for reduced motion.
function sky() {
  const canvas = document.querySelector<HTMLCanvasElement>('.sky');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const mint = (a: number) => `rgba(156,184,236,${a})`; // the sky-blue map colour
  const ink = (a: number) => `rgba(244,239,228,${a})`;
  const mono = getComputedStyle(root).getPropertyValue('--mono') || 'monospace';

  const airports: Record<string, [number, number]> = {
    SEA: [0.13, 0.16],
    SFO: [0.08, 0.42],
    LAX: [0.17, 0.68],
    ORD: [0.56, 0.2],
    JFK: [0.84, 0.32],
    ZRH: [0.72, 0.08],
    NRT: [0.93, 0.74],
    RGN: [0.62, 0.9],
  };
  const routes: [string, string, number][] = [
    ['LAX', 'JFK', 0.22],
    ['LAX', 'NRT', -0.18],
    ['LAX', 'RGN', -0.2],
    ['SFO', 'ZRH', 0.2],
    ['SEA', 'ORD', 0.15],
    ['ORD', 'JFK', 0.2],
    ['JFK', 'ZRH', -0.25],
    ['SFO', 'NRT', -0.12],
  ];
  const flights = routes.map((_, i) => ({ t: Math.random(), speed: 0.012 + (i % 3) * 0.004 }));

  const snippets = [
    'const gate = "E45";',
    'await taxi(runway["25L"]);',
    'SQUAWK 7000',
    'ADS-B A0F3C1 FL350 GS452',
    'git push origin main',
    'METAR KLAX 25008KT 10SM CLR',
    'fn route(from: Iata, to: Iata)',
    'HDG 250 · ALT 3000 · SPD 180',
    'npm run build && deploy',
    'V1 · ROTATE · V2',
    'type Flight = { id: string }',
    'ILS RWY 25L 111.10',
    'ATIS INFO KILO',
    'git commit -m "cleared for takeoff"',
    'while (inFlight) render();',
    'LAX ⇢ NRT  ETA 11:05',
    'tsc --noEmit ✓',
    'CONTACT SOCAL 124.3',
  ];
  type Token = { text: string; x: number; y: number; v: number; a: number; hot: boolean };
  let tokens: Token[] = [];
  let w = 0;
  let h = 0;

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = w < 700 ? 7 : 16;
    tokens = Array.from({ length: count }, (_, i) => ({
      text: snippets[i % snippets.length],
      x: Math.random() * w,
      y: Math.random() * h,
      v: 6 + Math.random() * 10,
      a: 0.05 + Math.random() * 0.07,
      hot: i % 5 === 0,
    }));
  };

  const at = (code: string) => [airports[code][0] * w, airports[code][1] * h] as const;
  const curve = (from: string, to: string, bend: number) => {
    const [x0, y0] = at(from);
    const [x2, y2] = at(to);
    const cx = (x0 + x2) / 2 - (y2 - y0) * bend;
    const cy = (y0 + y2) / 2 + (x2 - x0) * bend - h * 0.08;
    const point = (t: number) => [
      (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x2,
      (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y2,
    ];
    return { x0, y0, cx, cy, x2, y2, point };
  };

  const draw = (now: number, dt: number) => {
    ctx.clearRect(0, 0, w, h);

    // Radar scope centred on LAX
    const [lx, ly] = at('LAX');
    const reach = Math.max(w, h) * 0.32;
    ctx.lineWidth = 1;
    for (let r = 1; r <= 4; r++) {
      ctx.strokeStyle = mint(0.07 - r * 0.01);
      ctx.beginPath();
      ctx.arc(lx, ly, (reach * r) / 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = mint(0.05);
    ctx.beginPath();
    ctx.moveTo(lx - reach, ly);
    ctx.lineTo(lx + reach, ly);
    ctx.moveTo(lx, ly - reach);
    ctx.lineTo(lx, ly + reach);
    ctx.stroke();
    const sweep = (now / 4000) * Math.PI * 2;
    if ('createConicGradient' in ctx) {
      const cone = ctx.createConicGradient(sweep - 0.9, lx, ly);
      cone.addColorStop(0, mint(0));
      cone.addColorStop(0.14, mint(0.1));
      cone.addColorStop(0.143, mint(0));
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.arc(lx, ly, reach, 0, Math.PI * 2);
      ctx.fill();
    }

    // Routes and the flights on them
    ctx.setLineDash([2, 6]);
    routes.forEach(([from, to, bend], i) => {
      const c = curve(from, to, bend);
      ctx.strokeStyle = ink(0.09);
      ctx.beginPath();
      ctx.moveTo(c.x0, c.y0);
      ctx.quadraticCurveTo(c.cx, c.cy, c.x2, c.y2);
      ctx.stroke();

      const f = flights[i];
      f.t = (f.t + f.speed * dt) % 1;
      ctx.setLineDash([]);
      ctx.strokeStyle = mint(0.35);
      ctx.beginPath();
      for (let k = 0; k <= 12; k++) {
        const [px, py] = c.point(Math.max(0, f.t - 0.12 + (0.12 * k) / 12));
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
      const [px, py] = c.point(f.t);
      const [qx, qy] = c.point(Math.min(1, f.t + 0.01));
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.atan2(qy - py, qx - px));
      ctx.fillStyle = mint(0.85);
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.setLineDash([2, 6]);
    });
    ctx.setLineDash([]);

    // Airports
    ctx.font = `500 10px ${mono}`;
    ctx.textBaseline = 'middle';
    for (const code of Object.keys(airports)) {
      const [x, y] = at(code);
      const home = code === 'LAX';
      const pulse = home ? 3 + ((now / 600) % 6) : 0;
      ctx.strokeStyle = mint(home ? 0.6 : 0.3);
      ctx.beginPath();
      ctx.arc(x, y, 3 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = mint(home ? 0.9 : 0.45);
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink(home ? 0.5 : 0.25);
      ctx.fillText(code, x + 9, y - 8);
    }

    // Code and radio chatter drifting up
    ctx.font = `400 11px ${mono}`;
    for (const tok of tokens) {
      tok.y -= tok.v * dt;
      if (tok.y < -20) {
        tok.y = h + 20;
        tok.x = Math.random() * (w - 160);
        tok.text = snippets[Math.floor(Math.random() * snippets.length)];
      }
      const edge = Math.min(1, tok.y / (h * 0.15), (h - tok.y) / (h * 0.15));
      ctx.fillStyle = tok.hot ? mint(tok.a * 1.4 * edge) : ink(tok.a * edge);
      ctx.fillText(tok.text, tok.x, tok.y);
    }

    // Contrail behind the pointer
    const trail = pointer.trail.filter(p => now - p.t < 600);
    pointer.trail = trail;
    if (trail.length > 2) {
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const life = 1 - (now - trail[i].t) / 600;
        ctx.strokeStyle = ink(0.22 * life);
        ctx.lineWidth = 1 + life * 1.5;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      ctx.lineWidth = 1;
    }
  };

  resize();
  addEventListener('resize', resize);
  if (reduced) {
    flights.forEach(f => (f.t = 0.5));
    draw(0, 0);
    addEventListener('resize', () => draw(0, 0));
    return;
  }
  let last = performance.now();
  let frame = 0;
  const loop = (now: number) => {
    draw(now, Math.min(0.05, (now - last) / 1000));
    last = now;
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    if (!document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  });
}

// The cursor: a small plane that turns to its heading, a lagging reticle and a HUD readout.
// Over anything clickable the reticle locks on with corner brackets and says what a click does.
function flightCursor() {
  if (!finePointer) return;
  const el = document.createElement('div');
  el.className = 'reticle';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<span class="r-ring"><b></b><b></b><b></b><b></b></span>' +
    '<svg class="r-plane" viewBox="0 0 24 24"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>' +
    '<span class="r-hud"></span>';
  document.body.append(el);
  root.classList.add('cursor-on');
  const ring = el.querySelector<HTMLElement>('.r-ring')!;
  const planeEl = el.querySelector<SVGElement>('.r-plane')!;
  const hud = el.querySelector<HTMLElement>('.r-hud')!;

  const labelFor = (target: Element | null): string | null => {
    const hit = target?.closest<HTMLElement>('a, button, [role=tab], summary, label, [data-cursor]');
    if (!hit) return null;
    if (hit.dataset.cursor) return hit.dataset.cursor;
    if (hit.matches('[data-copy]')) return 'Copy';
    if (hit.matches('.dep-row')) return 'Board';
    if (hit.matches('[role=tab]')) return 'Select';
    if (hit.matches('a[target=_blank], a[href^="http"]')) return 'Open ↗';
    if (hit.matches('a[href^="mailto:"]')) return 'Contact';
    return 'Go';
  };

  let rx = innerWidth / 2;
  let ry = innerHeight / 2;
  let heading = 0;
  let lastX = 0;
  let lastY = 0;
  let locked: string | null = null;
  let idle = 0;

  document.addEventListener('pointerover', event => {
    locked = labelFor(event.target as Element);
    el.classList.toggle('lock', !!locked);
  });
  document.addEventListener('pointerdown', () => el.classList.add('press'));
  document.addEventListener('pointerup', () => el.classList.remove('press'));
  document.documentElement.addEventListener('pointerleave', () => el.classList.add('away'));
  document.documentElement.addEventListener('pointerenter', () => el.classList.remove('away'));

  const tick = () => {
    if (pointer.seen) {
      el.classList.add('live');
      const dx = pointer.x - lastX;
      const dy = pointer.y - lastY;
      if (dx * dx + dy * dy > 4) {
        const target = Math.atan2(dy, dx) + Math.PI / 2;
        let diff = target - heading;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        heading += diff * 0.25;
        idle = 0;
      } else idle++;
      lastX = pointer.x;
      lastY = pointer.y;
      const ease = reduced ? 1 : 0.18;
      rx += (pointer.x - rx) * ease;
      ry += (pointer.y - ry) * ease;
      planeEl.style.transform = `translate(${pointer.x}px, ${pointer.y}px) translate(-50%, -50%) rotate(${heading}rad)`;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      hud.style.transform = `translate(${rx + 26}px, ${ry + 14}px)`;
      const deg = String(Math.round(((heading * 180) / Math.PI + 360) % 360)).padStart(3, '0');
      hud.textContent = locked ?? `HDG ${deg}°`;
      el.classList.toggle('idle', !locked && idle > 50);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Framer-style motion (Motion, the vanilla build of Framer Motion): a spring entrance for the
// hero, magnetic buttons, cards that tilt toward the pointer, and departures that board in turn.
const springy = { type: 'spring', stiffness: 220, damping: 18 } as const;

function heroEntrance() {
  if (reduced) return;
  animate(
    '.hero .status, .hero .lede, .hero .actions .btn',
    { opacity: [0, 1], y: [18, 0] },
    { delay: stagger(0.07, { startDelay: 0.6 }), type: 'spring', stiffness: 120, damping: 18 },
  );
}

function magneticButtons() {
  if (!finePointer || reduced) return;
  document.querySelectorAll<HTMLElement>('.btn, .nav-cta, .copy').forEach(el => {
    el.addEventListener('pointermove', event => {
      const r = el.getBoundingClientRect();
      animate(
        el,
        {
          x: (event.clientX - r.left - r.width / 2) * 0.25,
          y: (event.clientY - r.top - r.height / 2) * 0.35,
        },
        springy,
      );
    });
    el.addEventListener('pointerleave', () =>
      animate(el, { x: 0, y: 0 }, { type: 'spring', stiffness: 300, damping: 11 }),
    );
  });
}

function tiltCards() {
  if (!finePointer || reduced) return;
  document.querySelectorAll<HTMLElement>('.pass, .id-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      if (card.classList.contains('reveal') && !card.classList.contains('in')) return;
      card.style.transition = 'opacity 0.8s';
      const r = card.getBoundingClientRect();
      const px = (event.clientX - r.left) / r.width - 0.5;
      const py = (event.clientY - r.top) / r.height - 0.5;
      const strength = card.classList.contains('pass') ? 3 : 9;
      animate(
        card,
        { rotateY: px * strength, rotateX: -py * strength, transformPerspective: 1200 },
        { type: 'spring', stiffness: 150, damping: 16 },
      );
    });
    card.addEventListener('pointerleave', () =>
      animate(card, { rotateY: 0, rotateX: 0 }, { type: 'spring', stiffness: 120, damping: 12 }),
    );
  });
}

function boardDepartures() {
  if (reduced) return;
  const rows = document.querySelectorAll<HTMLElement>('.dep-row');
  if (!rows.length) return;
  rows.forEach(row => (row.style.opacity = '0'));
  inView(
    '.departures',
    () => {
      animate(
        rows,
        { opacity: [0, 1], x: [-28, 0] },
        { delay: stagger(0.07, { startDelay: 0.15 }), type: 'spring', stiffness: 140, damping: 18 },
      );
    },
    { amount: 0.15 },
  );
}

// The Three.js globe is a separate bundle, fetched only when its section comes near the screen
// and only where WebGL works.
function loadGlobe() {
  const wrap = document.querySelector<HTMLElement>('[data-globe]');
  if (!wrap) return;
  const probe = document.createElement('canvas');
  if (!probe.getContext('webgl2') && !probe.getContext('webgl')) {
    wrap.classList.add('globe-off');
    return;
  }
  const observer = new IntersectionObserver(
    entries => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      const script = document.createElement('script');
      script.src = wrap.dataset.globe!;
      document.body.append(script);
    },
    { rootMargin: '600px 0px' },
  );
  observer.observe(wrap);
}

splitFlapHeadline();
losAngelesClock();
sky();
heroEntrance();
magneticButtons();
tiltCards();
boardDepartures();
loadGlobe();
flightCursor();
scrollProgress();
navSpy();
revealOnScroll();
playClipsOnScreen();
boardPreviews();
caseTabs();
followPointer();
copyEmail();

export {};
