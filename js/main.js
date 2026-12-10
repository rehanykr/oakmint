(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phoneQuery = window.matchMedia('(max-width: 760px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- Smooth scrolling ---------- */
  let lenis = null;
  if (!reduceMotion && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: true });
  }
  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);

  /* ---------- Top bar ---------- */
  const topbar = document.getElementById('topbar');
  let scrolledState = null;
  const updateTopbar = (y) => {
    const s = y > 12;
    if (s !== scrolledState) { topbar.classList.toggle('is-scrolled', s); scrolledState = s; }
  };

  // Dark top bar while it sits over the deep closing section.
  const cta = document.getElementById('cta');
  const topbarH = () => topbar.offsetHeight;
  const updateTopbarTone = () => {
    const r = cta.getBoundingClientRect();
    const dark = r.top < topbarH() / 2 && r.bottom > topbarH() / 2;
    topbar.classList.toggle('is-dark', dark);
  };

  /* ---------- Arrival fades ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- Exploded build ---------- */
  const xp = document.getElementById('showcase');
  const scene = document.getElementById('xp-scene');
  const page = document.getElementById('xp-page');
  const layers = Array.from(page.querySelectorAll('.xl'));
  const variants = layers.map((l) => Array.from(l.querySelectorAll('.xv')));
  const legend = Array.from(xp.querySelectorAll('[data-legend]'));
  const tradeEl = xp.querySelector('[data-trade]');
  const swatchEl = xp.querySelector('[data-swatch]');
  const THEMES = [
    { trade: 'Styled for a builder', swatch: '#9E5B3F' },
    { trade: 'Styled for a roofer', swatch: '#C46A32' },
    { trade: 'Styled for a clinic', swatch: '#B9786F' },
  ];
  const L = layers.length;
  const heroMark = document.querySelector('.hero__mark');
  const smooth = (t) => t * t * (3 - 2 * t);
  const ramp = (p, a, b) => clamp((p - a) / (b - a));

  // Timeline (0..1 across the pinned scroll)
  const EXPLODE = [0.06, 0.24];
  const PASSES = [0.30, 0.54];      // start of each redesign
  const STAGGER = 0.024, WIPE = 0.075;
  const COLLAPSE = [0.78, 0.94];

  let m = { top: 0, dist: 1, base: 1, phone: false, vh: window.innerHeight };

  const measure = () => {
    const phone = phoneQuery.matches;
    const pw = phone ? 390 : 1000, ph = phone ? 690 : 625;
    page.style.setProperty('--pw', pw + 'px');
    page.style.setProperty('--ph', ph + 'px');
    const base = Math.min(scene.clientWidth / pw, scene.clientHeight / ph);
    const rect = xp.getBoundingClientRect();
    const stageH = xp.querySelector('.xp__stage').offsetHeight;
    m = { top: rect.top + scrollY(), dist: Math.max(1, xp.offsetHeight - stageH), base, phone, vh: window.innerHeight };
    current = -1;
  };

  let current = -1, themeShown = 0;

  const render = (p) => {
    const e = smooth(ramp(p, EXPLODE[0], EXPLODE[1])) * (1 - smooth(ramp(p, COLLAPSE[0], COLLAPSE[1])));
    const rx = (m.phone ? 50 : 56) * e;
    const rz = (m.phone ? -24 : -34) * e;
    const s = m.base * (m.phone ? 0.94 - 0.28 * e : 0.92 - 0.24 * e);
    const lift = (m.phone ? 40 : 24) * e;
    page.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${s.toFixed(4)}) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
    page.style.setProperty('--e', e.toFixed(3));
    const gap = (m.phone ? 80 : 110) * e;

    let activeLayer = -1, theme = 0;
    for (let i = 0; i < L; i++) {
      layers[i].style.transform = `translate3d(0, 0, ${(i * gap).toFixed(1)}px)`;
      const v = variants[i];
      let wipeNow = -1;
      // Each redesign wipes through the stack from the bottom layer up.
      for (let k = 0; k < PASSES.length; k++) {
        const w = smooth(ramp(p, PASSES[k] + i * STAGGER, PASSES[k] + i * STAGGER + WIPE));
        const incoming = v[k + 1], outgoing = v[k];
        incoming.style.clipPath = w >= 1 ? 'none' : `inset(0 ${((1 - w) * 100).toFixed(2)}% 0 0)`;
        if (w > 0 && w < 1) { wipeNow = w; activeLayer = i; }
        // the outgoing face sits underneath and is hidden once fully covered
        outgoing.style.visibility = w >= 1 ? 'hidden' : 'visible';
        if (i === 3 && w > 0.5) theme = k + 1;
      }
      const li = legend.find((el) => +el.dataset.legend === i);
      if (li) {
        li.classList.toggle('is-active', wipeNow >= 0);
        li.style.setProperty('--w', wipeNow >= 0 ? wipeNow.toFixed(3) : '0');
      }
    }
    xp.style.setProperty('--legend', e.toFixed(3));

    if (theme !== themeShown) {
      themeShown = theme;
      swatchEl.style.setProperty('--sw', THEMES[theme].swatch);
      tradeEl.classList.add('is-swapping');
      clearTimeout(render.t);
      render.t = setTimeout(() => { tradeEl.textContent = THEMES[themeShown].trade; tradeEl.classList.remove('is-swapping'); }, 160);
    }
  };

  if (reduceMotion) {
    xp.classList.add('is-static');
    const still = () => { measure(); render(0.27); };
    still();
    window.addEventListener('resize', still);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(still);
    const onScroll = () => { updateTopbar(window.scrollY); updateTopbarTone(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return;
  }

  const tick = (time) => {
    if (lenis) lenis.raf(time);
    const y = scrollY();
    updateTopbar(y);
    updateTopbarTone();
    if (y < m.vh * 1.2) {
      heroMark.style.setProperty('--hy', (y * 0.18).toFixed(1) + 'px');
      heroMark.style.setProperty('--hr', (y * 0.006).toFixed(2) + 'deg');
    }
    const target = clamp((y - m.top) / m.dist);
    if (current < 0) current = target;
    else current += (target - current) * (lenis && !lenis.isTouching ? 0.3 : 0.16);
    if (Math.abs(target - current) < 0.00005) current = target;
    render(current);
    requestAnimationFrame(tick);
  };

  const remeasure = () => measure();
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(scene);
  window.addEventListener('resize', remeasure);
  phoneQuery.addEventListener?.('change', remeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  window.addEventListener('load', remeasure);
  requestAnimationFrame(tick);
})();
