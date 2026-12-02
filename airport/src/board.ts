// Script for the departures-board home page: the split-flap headline, LA clock, scroll progress,
// reveals, case-study tabs, hover previews on the board, clips that play only on screen, and the
// copy-email button. Without this script the page still reads top to bottom with every section
// open. Visitors who ask for reduced motion get the finished page with nothing moving.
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
    const select = (index: number) =>
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
        panels[i].hidden = i !== index;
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

splitFlapHeadline();
losAngelesClock();
scrollProgress();
navSpy();
revealOnScroll();
playClipsOnScreen();
boardPreviews();
caseTabs();
followPointer();
copyEmail();

export {};
