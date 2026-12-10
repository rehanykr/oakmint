(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Smooth scrolling ---------- */
  let lenis = null;
  if (!reduceMotion && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: true });
    const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  /* ---------- Top bar: frosted once you scroll, dark over the closing section ---------- */
  const topbar = document.getElementById('topbar');
  const cta = document.getElementById('cta');
  const setTopbar = () => {
    const h = topbar.offsetHeight;
    topbar.classList.toggle('is-scrolled', window.scrollY > 12);
    const r = cta.getBoundingClientRect();
    topbar.classList.toggle('is-dark', r.top < h / 2 && r.bottom > h / 2);
  };
  window.addEventListener('scroll', setTopbar, { passive: true });
  setTopbar();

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
})();
