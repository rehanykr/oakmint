(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (p, a, b) => clamp((p - a) / (b - a));
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  /* ---------- Smooth scrolling ---------- */
  let lenis = null;
  if (!reduceMotion && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: true });
  }
  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);

  /* ---------- Top bar ---------- */
  const topbar = document.getElementById('topbar');
  const cta = document.getElementById('cta');
  let curtainEdge = 0; // px from the top of the viewport to the curtain's bottom edge
  const setTopbar = (y) => {
    const h = topbar.offsetHeight;
    topbar.classList.toggle('is-scrolled', y > 12);
    const r = cta.getBoundingClientRect();
    const overCta = r.top < h / 2 && r.bottom > h / 2;
    topbar.classList.toggle('is-dark', overCta || curtainEdge > h / 2);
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

  /* ---------- Hero: the unveiling ---------- */
  const hero = document.getElementById('top');
  const stage = hero.querySelector('.uv__stage');
  const curtain = hero.querySelector('.uv__curtain');
  const pageL1 = hero.querySelector('.uv__page .uv__l1');
  const l1s = hero.querySelectorAll('.uv__l1');
  // words of the second line, grouped by position so both copies move together
  const lines2 = Array.from(hero.querySelectorAll('.uv__l2'));
  const words = [0, 1, 2].map((i) => lines2.map((l) => l.querySelectorAll('.uv__w')[i]));
  const fades = hero.querySelectorAll('.uv__fade');

  if (reduceMotion) {
    hero.classList.add('is-static', 'is-drawn');
    const onScroll = () => setTopbar(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return;
  }

  // Timeline across the pinned scroll (0..1)
  //   0.00–0.06  hold: "See it" large on the curtain
  //   0.06–0.50  "See it" settles into the headline
  //   0.16–0.78  the curtain lifts, its edge curving as it moves
  //   0.40–0.70  "before you pay." rises in, word by word
  //   0.60–0.84  the line, the button and the drawing arrive
  let m = { top: 0, dist: 1, vh: window.innerHeight, from: { x: 0, y: 0, s: 1 } };
  let current = -1, drawn = false;

  const measure = () => {
    l1s.forEach((el) => { el.style.transform = 'none'; });
    const r = pageL1.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const vw = stage.clientWidth, vh = stage.clientHeight;
    const target = Math.min(vw * (vw < 760 ? 0.84 : 0.82), vh * 0.55 * (r.width / r.height));
    m = {
      top: hero.getBoundingClientRect().top + scrollY(),
      dist: Math.max(1, hero.offsetHeight - stage.offsetHeight),
      vh,
      from: { x: vw / 2 - (r.left - sr.left + r.width / 2), y: vh / 2 - (r.top - sr.top + r.height / 2), s: target / r.width },
    };
    current = -1;
  };

  const render = (p) => {
    // first line: from huge and centred to its place in the headline
    const k = 1 - easeInOut(ramp(p, 0.06, 0.5));
    const tf = `translate3d(${(m.from.x * k).toFixed(1)}px, ${(m.from.y * k).toFixed(1)}px, 0) scale(${(1 + (m.from.s - 1) * k).toFixed(4)})`;
    l1s.forEach((el) => { el.style.transform = tf; });

    // curtain
    const lift = easeInOut(ramp(p, 0.16, 0.78));
    const curve = Math.sin(lift * Math.PI) * m.vh * 0.22;
    curtain.style.setProperty('--lift', (lift * 100).toFixed(2) + '%');
    curtain.style.setProperty('--curve', curve.toFixed(1) + 'px');
    curtain.style.visibility = lift >= 1 ? 'hidden' : 'visible';
    curtainEdge = (1 - lift) * m.vh;
    hero.style.setProperty('--cue', (1 - ramp(p, 0, 0.05)).toFixed(3));

    // second line
    words.forEach((pair, i) => {
      const w = easeOutQuart(ramp(p, 0.4 + i * 0.07, 0.56 + i * 0.07));
      const y = ((1 - w) * 135).toFixed(2);
      pair.forEach((el) => { if (el) el.style.transform = `translate3d(0, ${y}%, 0)`; });
    });

    // supporting line and button
    fades.forEach((el, i) => {
      const d = (i % 2) * 0.06;
      const f = easeOut(ramp(p, 0.6 + d, 0.78 + d));
      el.style.opacity = f.toFixed(3);
      el.style.transform = `translate3d(0, ${((1 - f) * 18).toFixed(1)}px, 0)`;
    });

    if (!drawn && p > 0.62) { drawn = true; hero.classList.add('is-drawn'); }
  };

  const tick = (time) => {
    if (lenis) lenis.raf(time);
    const y = scrollY();
    const target = clamp((y - m.top) / m.dist);
    if (current < 0) current = target;
    else current += (target - current) * (lenis && !lenis.isTouching ? 0.3 : 0.16);
    if (Math.abs(target - current) < 0.00005) current = target;
    render(current);
    setTopbar(y);
    requestAnimationFrame(tick);
  };

  measure();
  render(0);
  window.addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener('load', measure);
  requestAnimationFrame(tick);
})();
