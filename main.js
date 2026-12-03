/* Salinas Automoció — scroll experience */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  document.getElementById('yr').textContent = new Date().getFullYear();

  // Hide broken images (falls back to the navy gradient)
  $$('img').forEach(img => {
    const fail = () => img.classList.add('missing');
    if (img.complete && !img.naturalWidth) fail();
    img.addEventListener('error', fail);
  });

  // Split text into words for scroll-reveal
  $$('[data-words]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/)
      .map(w => `<span class="w">${w}</span>`).join(' ');
  });

  // Gauge ticks
  const ticks = $('.gauge__ticks');
  for (let i = 0; i <= 8; i++) {
    const a = (-135 + i * 33.75) * Math.PI / 180;
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    l.setAttribute('x1', 60 + Math.sin(a) * 40); l.setAttribute('y1', 60 - Math.cos(a) * 40);
    l.setAttribute('x2', 60 + Math.sin(a) * 45); l.setAttribute('y2', 60 - Math.cos(a) * 45);
    ticks.appendChild(l);
  }

  // Custom cursor
  const cursor = $('.cursor');
  if (cursor && matchMedia('(pointer:fine)').matches) {
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; });
    (function loop() {
      cx += (x - cx) * .2; cy += (y - cy) * .2;
      cursor.style.transform = `translate(${cx}px,${cy}px)`;
      requestAnimationFrame(loop);
    })();
    $$('a, .card').forEach(el => {
      el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
    });
  }

  if (typeof gsap === 'undefined' || reduce) {
    $('.loader')?.remove();
    $$('.manifest__text .w, .quote .w').forEach(w => (w.style.opacity = 1));
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  // Smooth scroll
  let lenis;
  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const t = a.getAttribute('href');
      if (t.length > 1 || t === '#top') { e.preventDefault(); lenis.scrollTo(t === '#top' ? 0 : t, { duration: 1.6 }); }
    }));
  }

  // Magnetic buttons
  $$('[data-magnetic]').forEach(el => {
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .4, duration: .4 });
    });
    el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1,.4)' }));
  });

  /* ---------- LOADER: 1998 → current year ---------- */
  const year = new Date().getFullYear();
  const num = $('.loader__num');
  const counter = { v: 1998 };
  lenis?.stop();
  gsap.timeline({ onComplete: () => { lenis?.start(); } })
    .to(counter, { v: year, duration: 1.6, ease: 'power2.inOut', onUpdate: () => (num.textContent = Math.round(counter.v)) }, 0)
    .to('.loader__bar span', { width: '100%', duration: 1.6, ease: 'power2.inOut' }, 0)
    .to('.loader', { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '+=.25')
    .set('.loader', { display: 'none' })
    .to('.hero__title .line>span', { y: 0, duration: 1.2, stagger: .1, ease: 'expo.out' }, '-=.5')
    .from('.hero__sln', { opacity: 0, scale: .9, duration: 1.6, ease: 'expo.out' }, '<');

  /* ---------- HERO: card opens to full screen ---------- */
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true } })
    .to('.hero__media', { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none' }, 0)
    .to('.hero__media img', { scale: 1, ease: 'none' }, 0)
    .to('.hero__sln', { scale: 1.6, opacity: 0, ease: 'none' }, 0)
    .to('.hero__glow', { opacity: 1, ease: 'none' }, .3)
    .to('.hero__text', { y: -80, ease: 'none' }, 0)
    .to('.hero__scroll', { opacity: 0, duration: .1 }, 0);

  /* ---------- word-by-word reveal ---------- */
  $$('[data-words]').forEach(el => {
    gsap.to($$('.w', el), {
      opacity: 1, stagger: .05, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true }
    });
  });

  /* ---------- counters ---------- */
  $$('.stat__n[data-count], .stat__n[data-count-since]').forEach(el => {
    const target = el.dataset.count ? +el.dataset.count : year - +el.dataset.countSince;
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 85%', once: true,
      onEnter: () => gsap.to(o, { v: target, duration: 2, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v)) })
    });
  });

  /* ---------- ENGINE: focus pull + tags ---------- */
  gsap.timeline({ scrollTrigger: { trigger: '.engine', start: 'top top', end: 'bottom bottom', scrub: true } })
    .to('.engine__img img', { scale: 1, filter: 'blur(0px) brightness(1)', ease: 'none' }, 0)
    .fromTo('.engine__copy', { opacity: 1, y: 0 }, { opacity: 0, y: -60, ease: 'none', duration: .35 }, .45)
    .to('.engine__tags li', { opacity: 1, stagger: .08, duration: .15 }, .55);

  /* ---------- SERVICES: horizontal pin ---------- */
  const track = $('.services__track');
  const dist = () => track.scrollWidth - innerWidth + 40;
  gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: '.services', pin: '.services__pin', start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true }
  });

  /* ---------- MARQUEE driven by scroll ---------- */
  $$('.marquee__row').forEach(row => {
    const dir = +row.dataset.dir;
    gsap.fromTo(row, { xPercent: dir > 0 ? 0 : -30 }, {
      xPercent: dir > 0 ? -30 : 0, ease: 'none',
      scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  /* ---------- image reveals ---------- */
  $$('.reveal-img').forEach(fig => {
    gsap.timeline({ scrollTrigger: { trigger: fig, start: 'top 85%', end: 'top 30%', scrub: 1 } })
      .to(fig, { clipPath: 'inset(0% 0 0 0)', ease: 'none' }, 0)
      .to($('img', fig), { scale: 1, ease: 'none' }, 0);
  });

  /* ---------- contact parallax ---------- */
  gsap.to('.contact__bg', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.footer__big', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'top 40%', scrub: true } });

  /* ---------- RPM gauge + gear ---------- */
  const needle = $('.gauge__needle'), red = $('.gauge__red'), gear = $('.gauge__gear');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: s => {
      const p = s.progress;
      needle.style.transform = `rotate(${-135 + p * 270}deg)`;
      red.style.strokeDasharray = `${p * 226} 302`;
    }
  });
  $$('[data-gear]').forEach(sec => {
    ScrollTrigger.create({
      trigger: sec, start: 'top 50%', end: 'bottom 50%',
      onToggle: s => { if (s.isActive) { gear.textContent = sec.dataset.gear; gsap.fromTo(gear, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: .3 }); } }
    });
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();

/* ---------- Gallery lightbox + contact form ---------- */
(() => {
  const lb = document.querySelector('.lightbox');
  const lbImg = lb.querySelector('img');
  document.querySelectorAll('.tile').forEach(t => t.addEventListener('click', () => {
    lbImg.src = t.dataset.full; lbImg.alt = t.querySelector('img').alt;
    lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
  }));
  const close = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); };
  lb.addEventListener('click', e => { if (e.target !== lbImg) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  if (window.gsap && window.ScrollTrigger && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.from('.tile', { y: 80, opacity: 0, duration: 1, ease: 'expo.out', stagger: .06,
      scrollTrigger: { trigger: '.gallery__grid', start: 'top 80%' } });
    gsap.from('.member', { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: .1,
      scrollTrigger: { trigger: '.team__grid', start: 'top 85%' } });
  }

  // El formulari obre el correu del visitant amb el missatge preparat.
  // Cal posar l'adreça del taller a data-to del <form> (index.html).
  const form = document.querySelector('.form');
  const msg = form.querySelector('.form__msg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const to = form.dataset.to.trim();
    const d = new FormData(form);
    if (!to) {
      msg.textContent = 'El formulari encara no està actiu. Truca\'ns al 93 803 91 77 i t\'atendrem de seguida.';
      return;
    }
    const body = `${d.get('comment')}\n\n— ${d.get('name')} (${d.get('email')})`;
    location.href = `mailto:${to}?subject=${encodeURIComponent('Petició web — ' + d.get('name'))}&body=${encodeURIComponent(body)}`;
    msg.textContent = 'Obrint el teu correu…';
  });
})();
