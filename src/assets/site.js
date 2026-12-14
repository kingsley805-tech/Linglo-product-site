// Linglo website: light/dark switch, the 3D hero, scroll tilt and the language ring. Works without it, too.
{
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Light or dark: follows the system until the visitor picks one.
  const themeBtn = document.querySelector('.theme');
  if (themeBtn) themeBtn.addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('linglo-theme', root.dataset.theme); } catch { /* storage off: the choice lasts this visit */ }
  });

  // Letter cubes: six faces from data-glyphs.
  for (const cube of document.querySelectorAll('.cube[data-glyphs]')) {
    for (const g of cube.dataset.glyphs.split(',')) {
      const f = document.createElement('span');
      f.className = 'f';
      f.textContent = g;
      cube.append(f);
    }
  }

  // Hero: the scene leans toward the pointer.
  const scene = document.querySelector('.scene[data-tilt]');
  if (scene && !still) {
    const hero = scene.closest('.hero');
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      scene.style.setProperty('--ry', `${-16 + x * 26}deg`);
      scene.style.setProperty('--rx', `${6 - y * 14}deg`);
    });
    hero.addEventListener('pointerleave', () => { scene.style.setProperty('--ry', '-16deg'); scene.style.setProperty('--rx', '6deg'); });
  }

  // Feature phones turn as they scroll through the screen.
  const tilts = [...document.querySelectorAll('[data-tilt-scroll]')];
  if (tilts.length && !still) {
    let queued = false;
    const update = () => {
      queued = false;
      const h = innerHeight;
      for (const el of tilts) {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > h) continue;
        const t = Math.max(-1, Math.min(1, (r.top + r.height / 2 - h / 2) / (h / 2)));
        el.style.setProperty('--t', t.toFixed(3));
      }
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  }

  // Language ring: arrows, keys, drag or swipe; turns slowly on its own until touched.
  const ring = document.querySelector('.ring');
  if (ring) {
    const cards = [...ring.querySelectorAll('.card')];
    const step = 360 / cards.length;
    const now = document.querySelector('.ring-now');
    let i = 0;
    let auto = !still;
    const place = () => {
      const r = parseFloat(getComputedStyle(ring).getPropertyValue('--r')) || 330;
      cards.forEach((c, k) => { c.style.transform = `rotateY(${k * step}deg) translateZ(${r}px)`; });
    };
    const show = (n) => {
      i = n;
      ring.style.setProperty('--a', `${-i * step}deg`);
      const k = ((i % cards.length) + cards.length) % cards.length;
      cards.forEach((c, j) => { c.classList.toggle('on', j === k); c.setAttribute('aria-selected', String(j === k)); });
      if (now) now.textContent = `${cards[k].querySelector('b').textContent} · ${cards[k].querySelector('span').textContent}`;
    };
    const stop = () => { auto = false; };
    for (const b of document.querySelectorAll('[data-ring]')) b.addEventListener('click', () => { stop(); show(i + Number(b.dataset.ring)); });
    ring.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); stop(); show(i + (e.key === 'ArrowRight' ? 1 : -1)); }
    });
    let startX = null; let startA = 0;
    ring.addEventListener('pointerdown', (e) => { stop(); startX = e.clientX; startA = -i * step; ring.classList.add('dragging'); ring.setPointerCapture(e.pointerId); });
    ring.addEventListener('pointermove', (e) => { if (startX !== null) ring.style.setProperty('--a', `${startA + (e.clientX - startX) * 0.4}deg`); });
    const end = (e) => {
      if (startX === null) return;
      const moved = (e.clientX - startX) * 0.4;
      startX = null;
      ring.classList.remove('dragging');
      show(i - Math.round(moved / step));
    };
    ring.addEventListener('pointerup', end);
    ring.addEventListener('pointercancel', end);
    addEventListener('resize', place);
    place();
    show(0);
    const timer = setInterval(() => { if (!auto) { clearInterval(timer); return; } if (!document.hidden) show(i + 1); }, 2600);
  }
}
