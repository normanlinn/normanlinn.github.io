// Script for the home page and articles: plays project clips only while they are on screen,
// reveals sections as they scroll in, and moves the soft spotlight with the pointer. Everything
// stays still for visitors who ask for reduced motion.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function playClipsOnScreen() {
  const clips = document.querySelectorAll<HTMLVideoElement>('video.case-clip, video.tile-clip');
  if (reduced.matches) {
    // Case-study clips get controls; tile clips stay on their poster.
    document.querySelectorAll<HTMLVideoElement>('video.case-clip').forEach(video => (video.controls = true));
    return;
  }
  const observer = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) {
          video.preload = 'auto';
          // A blocked autoplay leaves the poster visible.
          video.play().catch(() => {
            if (video.classList.contains('case-clip')) video.controls = true;
          });
        } else video.pause();
      }
    },
    { threshold: 0.35 },
  );
  clips.forEach(video => observer.observe(video));
}

function revealOnScroll() {
  const items = document.querySelectorAll<HTMLElement>('.reveal');
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('motion');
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
  items.forEach(item => {
    // Anything already on screen shows at once, so the first view never waits.
    if (item.getBoundingClientRect().top < innerHeight) item.classList.add('in');
    else observer.observe(item);
  });
}

function followPointer() {
  const spotlight = document.querySelector<HTMLElement>('.spotlight');
  if (!spotlight || reduced.matches || !matchMedia('(pointer: fine)').matches) return;
  let frame = 0;
  addEventListener('pointermove', event => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      spotlight.style.setProperty('--x', event.clientX + 'px');
      spotlight.style.setProperty('--y', event.clientY + 'px');
    });
  });
}

playClipsOnScreen();
revealOnScroll();
followPointer();
