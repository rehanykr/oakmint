(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phoneQuery = window.matchMedia('(max-width: 760px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeInOut = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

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

  /* ---------- Showcase ---------- */
  const showcase = document.getElementById('showcase');
  const frame = document.getElementById('frame');
  const screen = document.getElementById('screen');
  const sites = Array.from(screen.querySelectorAll('.site'));
  const pages = sites.map((s) => s.querySelector('.site__page'));
  const captionEl = showcase.querySelector('[data-caption]');
  const countEl = showcase.querySelector('[data-count]');
  const urlEl = frame.querySelector('[data-url]');
  const bars = Array.from(showcase.querySelectorAll('.caption__bars b'));
  const N = sites.length;

  const fitPage = (page, scr) => {
    const pageW = phoneQuery.matches ? 390 : 1280;
    page.style.setProperty('--page-w', pageW + 'px');
    const s = scr.clientWidth / pageW;
    return s;
  };

  if (reduceMotion) {
    // Still images: one frame per concept, showing the top of each site.
    const holder = document.getElementById('showcase-static');
    const wrap = document.createElement('div');
    wrap.className = 'wrap';
    sites.forEach((site) => {
      const fig = document.createElement('figure');
      const f = frame.cloneNode(true);
      f.removeAttribute('id');
      const scr = f.querySelector('.frame__screen');
      scr.removeAttribute('id');
      scr.innerHTML = '';
      const clone = site.cloneNode(true);
      scr.appendChild(clone);
      f.querySelector('[data-url]').textContent = site.dataset.url;
      scr.style.setProperty('--status', site.dataset.status);
      const cap = document.createElement('figcaption');
      cap.textContent = site.dataset.name;
      fig.append(f, cap);
      wrap.appendChild(fig);
    });
    holder.appendChild(wrap);
    holder.hidden = false;
    showcase.classList.add('is-static');
    const fitAll = () => holder.querySelectorAll('.frame__screen').forEach((scr) => {
      const page = scr.querySelector('.site__page');
      page.style.setProperty('--s', fitPage(page, scr));
    });
    fitAll();
    window.addEventListener('resize', fitAll);
    const onScroll = () => { updateTopbar(window.scrollY); updateTopbarTone(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return;
  }

  let m = { top: 0, dist: 1, screenH: 1, scale: 1, travel: [], vh: window.innerHeight };

  const measure = () => {
    const scale = fitPage(pages[0], screen);
    pages.forEach((p) => {
      p.style.setProperty('--page-w', phoneQuery.matches ? '390px' : '1280px');
    });
    const screenH = sites[0].clientHeight;
    const travel = pages.map((p) => Math.max(0, p.offsetHeight * scale - screenH));
    const rect = showcase.getBoundingClientRect();
    const top = rect.top + scrollY();
    const stageH = showcase.querySelector('.showcase__stage').offsetHeight;
    m = { top, dist: Math.max(1, showcase.offsetHeight - stageH), screenH, scale, travel, vh: window.innerHeight };
    // Apply scale once; translation is added per frame.
    current = -1; // force a redraw
  };

  // Timeline per concept (local time 0..1):
  //   0.00–0.12 hold on the top of the page
  //   0.12–0.80 the page scrolls itself
  //   0.84–1.00 the next concept slides in over it
  const HOLD = 0.12, SCROLL_END = 0.8, ENTER = 0.16;

  let target = 0, current = -1, activeIndex = -1, introLast = -1;

  const render = (p) => {
    const seg = p * N;
    let active = 0;
    for (let i = 0; i < N; i++) {
      const local = seg - i;
      // entrance of this site (the first is always present)
      const e = i === 0 ? 1 : easeOut(clamp((local + ENTER) / ENTER));
      // its own page scroll
      const s = easeInOut(clamp((local - HOLD) / (SCROLL_END - HOLD)));
      const y = s * m.travel[i];
      // the site underneath settles back slightly while the next one arrives
      const next = i < N - 1 ? easeOut(clamp((local - (1 - ENTER)) / ENTER)) : 0;
      const site = sites[i];
      const offset = (1 - e) * m.screenH * 0.1;
      const sc = 1 - next * 0.035;
      site.style.opacity = e.toFixed(4);
      site.style.visibility = e <= 0.001 || next >= 0.999 ? 'hidden' : 'visible';
      site.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
      pages[i].style.transform = `translate3d(0, ${(-y).toFixed(2)}px, 0) scale(${m.scale})`;
      if (e >= 0.5) active = i;
      if (bars[i]) bars[i].style.transform = `scaleX(${clamp(local).toFixed(4)})`;
    }
    if (active !== activeIndex) {
      activeIndex = active;
      const site = sites[active];
      countEl.textContent = `${active + 1} / ${N}`;
      urlEl.textContent = site.dataset.url;
      screen.style.setProperty('--status', site.dataset.status);
      captionEl.classList.add('is-swapping');
      clearTimeout(render.t);
      render.t = setTimeout(() => {
        captionEl.textContent = site.dataset.name;
        captionEl.classList.remove('is-swapping');
      }, 180);
    }
  };

  const renderIntro = (y) => {
    // The frame grows gently into place as it rises toward the pin.
    const r = clamp((y - (m.top - m.vh)) / m.vh);
    const k = Math.round(easeOut(r) * 1000) / 1000;
    if (k === introLast) return;
    introLast = k;
    frame.style.transform = `scale(${(0.94 + 0.06 * k).toFixed(4)})`;
  };

  const tick = (time) => {
    if (lenis) lenis.raf(time);
    const y = scrollY();
    updateTopbar(y);
    updateTopbarTone();
    target = clamp((y - m.top) / m.dist);
    // Light damping keeps touch scrolling (which Lenis leaves native) smooth too.
    if (current < 0) current = target;
    else current += (target - current) * (lenis && !lenis.isTouching ? 0.35 : 0.18);
    if (Math.abs(target - current) < 0.00005) current = target;
    render(current);
    renderIntro(y);
    requestAnimationFrame(tick);
  };

  const remeasure = () => { measure(); render(clamp(current < 0 ? 0 : current)); };
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(screen);
  window.addEventListener('resize', remeasure);
  phoneQuery.addEventListener?.('change', remeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  window.addEventListener('load', remeasure);
  requestAnimationFrame(tick);
})();
