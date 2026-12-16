/* Salinas Automoció · v2 — main.js
 * ------------------------------------------------------------------
 * EDITAR AQUÍ les dades del taller. Si whatsapp i email són buits,
 * el formulari demana al visitant que truqui.
 */
const CONFIG = Object.assign({
  whatsapp: '34674605241', // TEMPORAL per a la demo: número de Beltrán. Canviar pel WhatsApp del taller (amb prefix, només xifres)
  email: '',               // correu on arriben les peticions (si no hi ha WhatsApp)
  ga4: '',                 // ID de Google Analytics 4 (G-XXXXXXX). Només es carrega si el visitant accepta
  telefon: '93 803 91 77',
  nom: 'Salinas Automoció',
  mapa: 'SLN Salinas Automoció, Igualada',
  // horari per dia (0 = diumenge): trams en minuts des de les 00:00 (Google Maps, 16-12-2026)
  horari: { 1: [[480, 780], [900, 1140]], 2: [[480, 780], [900, 1140]], 3: [[480, 780], [900, 1140]], 4: [[480, 780], [900, 1140]], 5: [[420, 900]] },
  // demo del seguiment per matrícula
  demo: { matricula: '1430SLN', codi: '1998' },
  clau: 'salinas-v2-consent',
}, window.TALLER || {});

(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- any ---------- */
  const any = $('#any'); if (any) any.textContent = new Date().getFullYear();

  /* ---------- menú mòbil ---------- */
  const menuBtn = $('.menu'), nav = $('#nav');
  if (menuBtn && nav) {
    const set = open => { nav.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', open); menuBtn.setAttribute('aria-label', open ? 'Tanca el menú' : 'Obre el menú'); };
    menuBtn.addEventListener('click', () => set(!nav.classList.contains('is-open')));
    $$('a', nav).forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  /* ==========================================================
     1 · ESCENA: la càmera recorre el cotxe servei a servei
     Amb vídeo (assets/video/recorregut*.mp4): cada servei és un instant del vídeo
     (data-times del <video>) i el scroll fa avançar la càmera d'un a l'altre.
     Sense vídeo (o mentre carrega): zoom sobre la foto, amb data-fx/fy/z de cada servei.
     ========================================================== */
  const scene = $('.scene');
  if (scene) {
    const car = $('.scene__car', scene), vid = $('.scene__vid', scene);
    const hero = $('.hero', scene), gcard = $('.gcard', scene), shade = $('.scene__shade', scene);
    const hot = $('.hot', scene), rail = $('.rail', scene), hint = $('.scene__hint', scene);
    const bar = $('.scene__bar i', scene);
    const railBtns = $$('.rail button', scene);
    const cards = $$('.svc', scene), end = $('.scene__end', scene);
    const isPortrait = () => innerWidth / innerHeight < 1;
    const fotoStops = () => [{ fx: 52, fy: 50, z: isPortrait() ? 1 : .86, el: null, hero: true }]
      .concat(cards.map(el => ({ fx: +el.dataset.fx, fy: +el.dataset.fy, z: +el.dataset.z, el })))
      .concat([{ fx: +end.dataset.fx, fy: +end.dataset.fy, z: +end.dataset.z, el: end, hero: true }]);
    // amb vídeo cada parada ja és un pla fet: només cal centrar-lo (una mica a la dreta perquè no el tapi la fitxa)
    const videoStops = () => fotoStops().map(st =>
      st.el === end ? { fx: isPortrait() ? 50 : 47, fy: 52, z: isPortrait() ? 1 : .85, el: end, hero: true, fi: true } // final: cotxe de perfil, el nom a la dreta de la fitxa
      : st.hero ? st : { fx: 50, fy: 50, z: isPortrait() ? 1.6 : 1.12, el: st.el });
    let stops = fotoStops();
    const N = stops.length - 1;
    const HOLD = 0.32;                          // part de cada tram en què la càmera es queda quieta
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeV = t => t * t * (3 - 2 * t);     // el vídeo ja porta el seu moviment: corba suau
    let IW = 2688, IH = 1520, media = car, useVid = false, times = [];
    let vw = 0, vh = 0, portrait = false, s0 = 1, cur = 0, target = 0, running = false, visible = true, lastActive = -1, lastCard = -2;

    const measure = () => {
      vw = innerWidth; vh = scene.querySelector('.scene__pin').clientHeight;
      portrait = vw / vh < 1;
      s0 = portrait ? (vw * 1.18) / IW : Math.max(vw / IW, vh / IH);
      media.style.width = IW * s0 + 'px'; media.style.height = IH * s0 + 'px';
    };
    // on ha de quedar el punt enfocat a la pantalla
    const screenPoint = st => {
      if (st.fi) return portrait ? [vw * .5, vh * .32] : [vw * .62, vh * .5];
      if (st.hero) return portrait ? [vw * .5, vh * .6] : [vw * .6, vh * .56];
      if (useVid) return portrait ? [vw * .5, vh * .38] : [vw * .58, vh * .5];
      return portrait ? [vw * .5, vh * .34] : [vw * .64, vh * .52];
    };
    const camera = (a, b, e) => {
      const A = stops[a], B = stops[b];
      const fx = (A.fx + (B.fx - A.fx) * e) / 100, fy = (A.fy + (B.fy - A.fy) * e) / 100;
      const z = A.z * Math.pow(B.z / A.z, e);
      const pa = screenPoint(A), pb = screenPoint(B);
      const sx = pa[0] + (pb[0] - pa[0]) * e, sy = pa[1] + (pb[1] - pa[1]) * e;
      const W = IW * s0 * z, H = IH * s0 * z;
      let tx = sx - fx * W, ty = sy - fy * H;
      // si la imatge és més gran que la pantalla, que no se'n vegin les vores; si és més petita, va lliure (el fons és el mateix blau)
      if (W >= vw) tx = clamp(tx, vw - W, 0);
      if (H >= vh) ty = clamp(ty, vh - H, 0);
      return { tx, ty, z, px: tx + fx * W, py: ty + fy * H };
    };

    // vídeo: només un salt cada vegada (si no, el navegador s'encalla)
    let seeking = false, pendingT = null;
    const seekTo = t => {
      if (seeking) { pendingT = t; return; }
      if (Math.abs(vid.currentTime - t) < 1 / 60) return;
      seeking = true; vid.currentTime = t;
    };

    const render = P => {
      const k = Math.min(N, Math.floor(P)), t = P - k;
      const moving = k < N && t > HOLD;
      const m = moving ? (t - HOLD) / (1 - HOLD) : 0;
      const e = ease(m);
      const c = camera(k, Math.min(N, k + 1), e);
      media.style.transform = `translate3d(${c.tx}px,${c.ty}px,0) scale(${c.z})`;
      if (useVid) seekTo(times[k] + (times[Math.min(N, k + 1)] - times[k]) * easeV(m));

      const active = clamp(Math.floor(P + (1 - HOLD) / 2), 0, N);
      // la fitxa marxa quan la càmera arrenca i surt la nova quan arriba (mai dues fitxes alhora)
      const card = !moving || m < .1 ? k : m > .9 ? k + 1 : -1;
      if (active !== lastActive || card !== lastCard) {
        stops.forEach((st, i) => st.el && st.el.classList.toggle('is-on', i === card));
        railBtns.forEach((b, i) => { const on = i + 1 === active; b.classList.toggle('is-on', on); if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
        rail.classList.toggle('is-on', active >= 1 && active <= N - 1);
        lastActive = active; lastCard = card;
      }
      const settled = !useVid && !moving && !stops[k].hero;
      hot.classList.toggle('is-on', settled);
      if (settled) hot.style.transform = `translate(${c.px}px,${c.py}px)`;

      const h = 1 - clamp((P - .3) / .35);
      hero.style.opacity = h; hero.style.transform = `translateY(${(1 - h) * -30}px)`;
      hero.style.visibility = h < .02 ? 'hidden' : '';
      gcard.style.opacity = h; gcard.style.visibility = h < .02 ? 'hidden' : '';
      shade.style.setProperty('--shade', active === 0 ? 1 : portrait ? .9 : .8);
      if (hint) hint.style.opacity = P < .15 ? 1 : 0;
      if (bar) bar.style.transform = `scaleX(${P / (N + HOLD)})`;
    };
    const readScroll = () => {
      const r = scene.getBoundingClientRect();
      return clamp(-r.top / (scene.offsetHeight - vh)) * (N + HOLD);
    };
    const loop = () => {
      target = readScroll();
      cur = reduce ? target : cur + (target - cur) * .14;
      if (Math.abs(target - cur) < .0008) cur = target;
      render(cur);
      if (visible && cur !== target) requestAnimationFrame(loop); else running = false;
    };
    const kick = () => { if (!running && visible) { running = true; requestAnimationFrame(loop); } };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', () => { if (useVid) stops = videoStops(); else stops = fotoStops(); measure(); lastActive = -1; render(cur = readScroll()); });
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }).observe(scene);
    measure(); render(cur = target = readScroll());
    if (car.complete) render(cur); else car.addEventListener('load', () => render(cur), { once: true });

    // el vídeo es carrega després de la foto; quan té el primer fotograma, substitueix la foto
    if (vid && vid.dataset.src) {
      times = vid.dataset.times.split(',').map(Number);
      const go = () => {
        if (navigator.connection && navigator.connection.saveData) return;   // estalvi de dades: es queda la foto
        const mobil = vid.dataset.srcMobil && matchMedia('(max-width: 700px)').matches;
        const src = mobil ? vid.dataset.srcMobil : vid.dataset.src;
        // es baixa sencer abans de fer-lo servir: així cada salt del scroll és immediat (no espera la xarxa)
        fetch(src).then(r => { if (!r.ok) throw 0; return r.blob(); })
          .then(b => { vid.src = URL.createObjectURL(b); vid.load(); })
          .catch(() => { vid.src = src; vid.load(); });
        vid.addEventListener('seeked', () => { seeking = false; if (pendingT !== null) { const t = pendingT; pendingT = null; seekTo(t); } });
        vid.addEventListener('loadeddata', () => {
          if (times.length !== N + 1) return;            // si no quadra amb els serveis, es queda la foto
          useVid = true; media = vid; IW = vid.videoWidth; IH = vid.videoHeight; stops = videoStops();
          scene.classList.add('is-video');
          measure(); lastActive = -1; render(cur);
        }, { once: true });
        vid.load();
      };
      if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
    }

    // clic al carril: anar a aquell servei
    railBtns.forEach(b => b.addEventListener('click', () => {
      const k = +b.dataset.go;
      const raw = (k + HOLD * .4) / (N + HOLD);
      const top = scene.getBoundingClientRect().top + scrollY + raw * (scene.offsetHeight - vh);
      scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    }));
  }

  /* ---------- aparició en fer scroll ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  } else $$('.reveal').forEach(el => el.classList.add('is-in'));

  /* ---------- la nota de Google puja de 0 a 4,7 ---------- */
  const notaEl = $('.js-nota');
  if (notaEl && 'IntersectionObserver' in window && !reduce) {
    const fi = parseFloat(notaEl.dataset.nota);
    const pinta = v => { notaEl.textContent = v.toFixed(1).replace('.', ','); };
    pinta(0);
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return; io.disconnect();
      const t0 = performance.now(), dur = 1400;
      const pas = t => { const p = Math.min(1, (t - t0) / dur); pinta(fi * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(pas); };
      requestAnimationFrame(pas);
    }, { threshold: .5 });
    io.observe(notaEl);
  }

  /* ---------- vídeo de la restauració: només es carrega quan es veu ---------- */
  const vid = $('.spec__vid video');
  if (vid) {
    if (reduce) { vid.controls = true; vid.src = vid.dataset.src; }
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting) { if (!vid.src) vid.src = vid.dataset.src; vid.play().catch(() => {}); }
        else if (vid.src) vid.pause();
      }, { threshold: .35 }).observe(vid);
    }
  }

  /* ---------- fotos ampliades ---------- */
  const lb = $('#lightbox');
  if (lb && lb.showModal) {
    const img = $('img', lb);
    $$('.shot').forEach(b => b.addEventListener('click', () => { img.src = b.dataset.full; img.alt = $('img', b).alt; lb.showModal(); }));
    $('.lightbox__x', lb).addEventListener('click', () => lb.close());
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  }

  /* ---------- obert / tancat ara (hora d'Espanya) ---------- */
  const DIES = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
  const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const ara = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: (+p.hour % 24) * 60 + +p.minute };
  };
  const pintaEstat = () => {
    const el = $('#estat'); if (!el) return;
    const { d, m } = ara(), avui = CONFIG.horari[d] || [];
    const tram = avui.find(([a, b]) => m >= a && m < b);
    let txt;
    if (tram) { txt = `Obert ara · fins a les ${hhmm(tram[1])}`; el.className = 'estat is-open'; }
    else {
      let seg = avui.find(([a]) => a > m), quan = 'avui';
      if (!seg) for (let i = 1; i <= 7; i++) { const dd = (d + i) % 7; if (CONFIG.horari[dd]) { seg = CONFIG.horari[dd][0]; quan = i === 1 ? 'demà' : `el ${DIES[dd]}`; break; } }
      txt = `Tancat ara · obrim ${quan} a les ${hhmm(seg[0])}`; el.className = 'estat is-closed';
    }
    $('.estat__txt', el).textContent = txt;
    $$('#horari tr').forEach(tr => tr.classList.toggle('hoy', +tr.dataset.d === d));
  };
  pintaEstat(); setInterval(pintaEstat, 60000);

  /* ---------- seguiment per matrícula (demo) ---------- */
  const fm = $('#form-matricula');
  if (fm) {
    const mat = $('#t-matricula'), codi = $('#t-codi'), msg = $('#t-msg'), res = $('#t-result');
    mat.addEventListener('input', () => { mat.value = mat.value.toUpperCase().replace(/[^0-9A-Z ]/g, ''); });
    codi.addEventListener('input', () => { codi.value = codi.value.replace(/\D/g, ''); });
    fm.addEventListener('submit', e => {
      e.preventDefault();
      const m = mat.value.replace(/\s/g, '').toUpperCase();
      if (!m || codi.value.length !== 4) { msg.textContent = 'Escriu la matrícula i el codi de 4 xifres.'; res.hidden = true; return; }
      if (m === CONFIG.demo.matricula && codi.value === CONFIG.demo.codi) {
        msg.textContent = ''; res.hidden = false;
        res.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      } else {
        res.hidden = true;
        msg.textContent = 'No trobem aquesta matrícula. És una demo: prova amb 1430 SLN i el codi 1998.';
      }
    });
  }

  /* ---------- botons "Demana cita" ---------- */
  const form = $('#form-cita');
  $$('.js-cita').forEach(a => a.addEventListener('click', () => {
    const motiu = a.dataset.motivo;
    if (motiu && form) { const r = $$('input[name=motiu]', form).find(x => x.value === motiu); if (r) r.checked = true; }
    setTimeout(() => { const f = form && $('.fstep.is-on input, .fstep.is-on textarea', form); if (f) f.focus({ preventScroll: true }); }, 700);
  }));

  /* ---------- formulari per passos: validació + antispam + WhatsApp ---------- */
  if (form) {
    const t0 = Date.now();
    const steps = $$('.fstep', form), msg = $('.form__msg', form);
    const btnSeg = $('#f-seg'), btnEnr = $('#f-enrere'), pasEl = $('#f-pas'), barEl = $('#f-bar');
    const missatges = { nom: 'Escriu el teu nom.', telefon: 'Escriu un telèfon vàlid (9 xifres).', motiu: 'Tria què necessita el cotxe.', privacitat: 'Has d\'acceptar la política de privacitat.' };
    let pas = 0;
    form.classList.add('is-steps');
    const mostra = i => {
      pas = i;
      steps.forEach((s, j) => s.classList.toggle('is-on', j === i));
      pasEl.textContent = i + 1; barEl.style.width = ((i + 1) / steps.length * 100) + '%';
      btnEnr.hidden = i === 0;
      btnSeg.textContent = i === steps.length - 1 ? 'Envia per WhatsApp' : 'Següent →';
      msg.textContent = ''; msg.className = 'form__msg';
    };
    const valida = el => {
      const campo = el.closest('.campo'); if (!campo) return true;
      const ok = el.type === 'radio' ? !!$(`input[name="${el.name}"]:checked`, form) : el.checkValidity();
      campo.classList.toggle('is-invalid', !ok);
      el.setAttribute('aria-invalid', !ok);
      const err = $('.error', campo); if (err) err.textContent = ok ? '' : (missatges[el.name] || 'Revisa aquest camp.');
      return ok;
    };
    const validaPas = i => {
      const camps = $$('input,textarea', steps[i]).filter(el => el.name !== 'web' && el.required);
      const vistos = new Set(), dolents = [];
      camps.forEach(el => { if (el.type === 'radio') { if (vistos.has(el.name)) return; vistos.add(el.name); } if (!valida(el)) dolents.push(el); });
      if (dolents.length) dolents[0].focus();
      return !dolents.length;
    };
    $$('input,textarea', form).forEach(el => {
      el.addEventListener('input', () => { if (el.closest('.campo')?.classList.contains('is-invalid')) valida(el); });
      el.addEventListener('change', () => { if (el.type === 'radio') valida(el); });
    });
    btnEnr.addEventListener('click', () => mostra(Math.max(0, pas - 1)));
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!validaPas(pas)) return;
      if (pas < steps.length - 1) { mostra(pas + 1); const f = $('input:not([type=radio]),textarea', steps[pas]) || $('input', steps[pas]); if (f) f.focus(); return; }
      // antispam: camp trampa ple o enviament en menys de 4 s => bot
      if (form.web.value || Date.now() - t0 < 4000) { msg.textContent = 'Gràcies. Hem rebut la teva petició.'; return; }
      const d = Object.fromEntries(new FormData(form));
      const text = `Hola, vull demanar cita a ${CONFIG.nom}.\n\n` +
        `Nom: ${d.nom}\nTelèfon: ${d.telefon}\nNecessito: ${d.motiu}` +
        (d.cotxe ? `\nCotxe: ${d.cotxe}` : '') + (d.missatge ? `\n\n${d.missatge}` : '');
      if (CONFIG.whatsapp) {
        window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        msg.className = 'form__msg ok'; msg.textContent = 'Obrint WhatsApp amb la teva petició. Només l\'has d\'enviar.';
      } else if (CONFIG.email) {
        location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Cita: ' + d.motiu)}&body=${encodeURIComponent(text)}`;
        msg.className = 'form__msg ok'; msg.textContent = 'Obrint el teu correu amb la petició preparada.';
      } else {
        msg.className = 'form__msg ko';
        msg.innerHTML = `La cita en línia s'activarà aviat. Mentrestant, truca'ns al <a href="tel:+34${CONFIG.telefon.replace(/\D/g, '')}">${CONFIG.telefon}</a>.`;
      }
    });
    mostra(0);
  }

  /* ---------- galetes (consentiment) ---------- */
  const KEY = CONFIG.clau;
  const banner = $('#cookies'), prefs = $('#cookies-prefs');
  const llegeix = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const desa = c => { try { localStorage.setItem(KEY, JSON.stringify({ ...c, data: new Date().toISOString() })); } catch {} aplica(c); if (banner) banner.hidden = true; };
  const carregaMapa = () => {
    const box = $('#mapa'); if (!box || $('iframe', box)) return;
    box.innerHTML = `<iframe title="Mapa: ${CONFIG.mapa}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(CONFIG.mapa)}&output=embed"></iframe>`;
  };
  const carregaAnalitica = () => {
    if (!CONFIG.ga4 || window.gtag) return;
    const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.ga4}`; document.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date()); gtag('config', CONFIG.ga4, { anonymize_ip: true });
  };
  function aplica(c) { if (c?.externs) carregaMapa(); if (c?.analitica) carregaAnalitica(); }
  const actual = llegeix();
  if (actual) aplica(actual); else if (banner) banner.hidden = false;
  if (banner) banner.addEventListener('click', e => {
    const b = e.target.closest('[data-ck]'); if (!b) return;
    const acc = b.dataset.ck;
    if (acc === 'acceptar') desa({ analitica: true, externs: true });
    else if (acc === 'rebutjar') desa({ analitica: false, externs: false });
    else if (acc === 'configurar') { prefs.hidden = false; b.textContent = 'Desa la selecció'; b.dataset.ck = 'desar'; }
    else if (acc === 'desar') desa({ analitica: $('#ck-analitica').checked, externs: $('#ck-externos').checked });
  });
  $$('[data-cookies-open]').forEach(b => b.addEventListener('click', () => {
    const c = llegeix() || {}; $('#ck-analitica').checked = !!c.analitica; $('#ck-externos').checked = !!c.externs;
    prefs.hidden = false; banner.hidden = false; banner.querySelector('button').focus();
  }));
  const btnMapa = $('#cargar-mapa');
  if (btnMapa) btnMapa.addEventListener('click', () => { desa({ ...(llegeix() || {}), externs: true }); carregaMapa(); });
})();
