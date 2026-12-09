/* =====================================================================
   PIZZERÍA SNORLAX — script.js
   Un solo bucle rAF · Lenis (scroll suave) · anime.js (detalles)
   Todo es mejora progresiva: si una CDN falla, la página se ve completa.
   ===================================================================== */

/* ---------- CONSTANTES ÚNICAS (aquí vive el número de WhatsApp) ---------- */
const CONFIG = {
  WHATSAPP: "529617898198",
  WHATSAPP_2: "529986836638",
  ENVIO: 20,
  ORILLA: 30,
  PRECIOS: { basica: 120, especialidad: 150, casa: 200 },
  MARTES: 170
};

(() => {
  'use strict';

  /* ---------- Utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const safe = fn => { try { fn(); } catch (e) { console.error(e); } };
  const root = document.documentElement;
  const body = document.body;
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches && !rm;
  const hasAnime = () => typeof window.anime === 'function';
  const mulberry = seed => () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const money = n => '$' + n;

  root.classList.add('js');
  if (rm) root.classList.add('rm');

  let lenis = null;
  let dirty = true;

  /* =====================================================================
     WHATSAPP
     ===================================================================== */
  const fmtPhone = n => String(n).slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
  const waURL = (msg, num = CONFIG.WHATSAPP) =>
    `https://wa.me/${num}` + (msg ? `?text=${encodeURIComponent(msg)}` : '');
  const hide = el => { if (el) { el.hidden = true; el.style.display = 'none'; } };

  function setupWhatsApp() {
    if (CONFIG.WHATSAPP) {
      $$('[data-phone]').forEach(el => { el.textContent = fmtPhone(CONFIG.WHATSAPP); });
    }
    if (CONFIG.WHATSAPP_2) {
      $$('[data-phone2]').forEach(el => { el.textContent = fmtPhone(CONFIG.WHATSAPP_2); });
    }
    if (!CONFIG.WHATSAPP) {
      // Sin número: se ocultan botones y envío con elegancia
      $$('[data-wa]').forEach(hide);
      hide($('#waFloat')); hide($('#btnSend')); hide($('#fSend'));
      return;
    }
    $$('[data-wa]').forEach(a => {
      const num = a.dataset.num === '2' && CONFIG.WHATSAPP_2 ? CONFIG.WHATSAPP_2 : CONFIG.WHATSAPP;
      a.href = waURL(a.dataset.wa, num);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* =====================================================================
     CARGADOR + ENTRADA
     ===================================================================== */
  let readyDone = false;

  function splitLetters() {
    $$('[data-split]').forEach(el => {
      const frag = document.createDocumentFragment();
      el.childNodes.forEach(n => {
        if (n.nodeType !== 3) { frag.appendChild(n.cloneNode(true)); return; }
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.style.cssText = 'display:inline-block;white-space:nowrap';
          [...tok].forEach(c => {
            const s = document.createElement('span');
            s.className = 'ch'; s.textContent = c; w.appendChild(s);
          });
          frag.appendChild(w);
        });
      });
      el.textContent = '';
      el.appendChild(frag);
    });
  }

  function heroIntro() {
    if (hasAnime() && $('.ch')) {
      anime({
        targets: '.ch',
        translateY: ['110%', 0],
        rotate: [8, 0],
        opacity: [0, 1],
        delay: anime.stagger(28),
        duration: 900,
        easing: 'easeOutExpo'
      });
    }
    setTimeout(() => root.classList.remove('anime-ok'), 4500);
  }

  function ready() {
    if (readyDone) return;
    readyDone = true;
    root.classList.remove('is-loading');
    body.classList.add('is-ready');
    safe(heroIntro);
  }

  function runLoader() {
    const L = $('#loader');
    if (!L) { ready(); return; }
    const num = $('#loaderNum');
    const dots = $$('.loader__ring i');
    root.classList.add('is-loading');
    const DUR = 1450, t0 = performance.now();
    let opened = false;
    const open = () => {
      if (opened) return; opened = true;
      L.classList.add('is-open');
      setTimeout(ready, 380);
      setTimeout(() => L.classList.add('is-done'), 800);
    };
    const step = now => {
      const p = clamp((now - t0) / DUR);
      num.textContent = Math.round(easeOut(p) * 100);
      const on = Math.ceil(p * dots.length);
      dots.forEach((d, i) => d.classList.toggle('on', i < on));
      if (p < 1) requestAnimationFrame(step); else open();
    };
    requestAnimationFrame(step);
    // Seguros: pase lo que pase, a los 2.4 s todo queda listo
    setTimeout(() => { open(); ready(); L.classList.add('is-done'); }, 2400);
  }

  /* =====================================================================
     REVELADOS (IntersectionObserver + respaldo por geometría)
     ===================================================================== */
  const pending = new Set();
  let io = null;

  function countUp(el) {
    const to = +el.dataset.count;
    if (!hasAnime() || rm) return;
    const o = { v: 0 };
    el.textContent = '0';
    anime({
      targets: o, v: to, round: 1, duration: 1400, easing: 'easeOutExpo',
      update: () => { el.textContent = o.v; },
      complete: () => { el.textContent = to; }
    });
    setTimeout(() => { el.textContent = to; }, 2200);
  }

  function onReveal(el) {
    $$('[data-count]', el).forEach(countUp);
    if (hasAnime() && !rm) {
      $$('.badge', el).forEach(b => anime({
        targets: b, scale: [.6, 1], opacity: [0, 1], duration: 900, delay: 350, easing: 'easeOutElastic(1,.6)'
      }));
    }
  }

  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    pending.delete(el);
    if (io) io.unobserve(el);
    safe(() => onReveal(el));
  }

  function geoReveal() {
    if (!pending.size) return;
    const vh = innerHeight;
    pending.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * .96 && r.bottom > 0) reveal(el);
    });
  }

  function initReveals() {
    const els = $$('.reveal, .rl');
    if (rm) { els.forEach(reveal); return; }
    els.forEach(el => pending.add(el));
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(es => {
        es.forEach(e => { if (e.isIntersecting) reveal(e.target); });
      }, { rootMargin: '0px 0px -8% 0px', threshold: .01 });
      els.forEach(el => io.observe(el));
    }
    setTimeout(geoReveal, 2000);
    // Si el bloque de «.badge» quedó oculto por anime-ok y nunca se revela, el timeout de heroIntro lo libera
  }

  /* =====================================================================
     LENIS + NAVEGACIÓN
     ===================================================================== */
  function initLenis() {
    if (rm || typeof window.Lenis !== 'function') return;
    lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .95 });
    lenis.on('scroll', () => { dirty = true; });
    $$('#rail, #lb').forEach(el => el.setAttribute('data-lenis-prevent', ''));
  }

  const scrollToEl = el => {
    if (lenis) lenis.scrollTo(el, { offset: -72, duration: 1.6 });
    else el.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'start' });
  };

  function initNav() {
    const burger = $('#burger'), mm = $('#mm');
    const setMenu = open => {
      body.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      mm.setAttribute('aria-hidden', String(!open));
      if (lenis) open ? lenis.stop() : lenis.start();
      else root.classList.toggle('is-loading', open);
    };
    burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
    addEventListener('keydown', e => { if (e.key === 'Escape' && body.classList.contains('menu-open')) setMenu(false); });
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const t = $(id);
      if (!t) return;
      e.preventDefault();
      if (body.classList.contains('menu-open')) setMenu(false);
      setTimeout(() => scrollToEl(t), body.classList.contains('menu-open') ? 60 : 0);
    });
  }

  /* =====================================================================
     MANIFIESTO: palabras
     ===================================================================== */
  function initWords() {
    if (rm) return;
    const h = $('[data-words]');
    if (!h) return;
    let i = 0;
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = tok; s.style.setProperty('--i', i++);
            frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(h);
    h.style.setProperty('--n', i);
  }

  /* =====================================================================
     PIZZA 3D (anatomía)
     ===================================================================== */
  let pz = null;
  function buildPizza() {
    pz = $('#pz');
    if (!pz || rm) { pz = null; return; }
    const rnd = mulberry(7);
    let cheese = '';
    for (let k = 0; k < 16; k++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 40;
      const w = 14 + rnd() * 14, h = 10 + rnd() * 12;
      cheese += `<i style="left:${50 + Math.cos(a) * r - w / 2}%;top:${50 + Math.sin(a) * r - h / 2}%;width:${w}%;height:${h}%;transform:rotate(${(rnd() * 180) | 0}deg)"></i>`;
    }
    for (let k = 0; k < 6; k++) {
      const a = rnd() * 6.283, r = rnd() * 34;
      cheese += `<i class="th" style="left:${50 + Math.cos(a) * r - 14}%;top:${50 + Math.sin(a) * r - 1.5}%;width:28%;height:3%;transform:rotate(${(rnd() * 180) | 0}deg)"></i>`;
    }
    let ing = '';
    const peps = [[0, 0]];
    for (let k = 0; k < 6; k++) peps.push([.66, k * 60 + rnd() * 24]);
    peps.push([.32, 40], [.32, 220]);
    peps.forEach(([r, a]) => {
      const x = 50 + Math.cos(a * Math.PI / 180) * r * 40, y = 50 + Math.sin(a * Math.PI / 180) * r * 40;
      ing += `<span class="pz__pep" style="left:${x - 7}%;top:${y - 7}%"></span>`;
    });
    for (let k = 0; k < 6; k++) {
      const a = (k * 60 + 30 + rnd() * 16) * Math.PI / 180, r = .46 + rnd() * .2;
      ing += `<span class="pz__ham" style="left:${50 + Math.cos(a) * r * 40 - 6.5}%;top:${50 + Math.sin(a) * r * 40 - 6.5}%;transform:rotate(${(rnd() * 90) | 0}deg)"></span>`;
    }
    pz.innerHTML =
      `<div class="pz__shadow"></div>
       <div class="pz__layer pz__dough" data-i="0" style="--i:0"></div>
       <div class="pz__layer pz__sauce" data-i="1" style="--i:1"></div>
       <div class="pz__layer pz__cheese" data-i="2" style="--i:2">${cheese}</div>
       <div class="pz__layer pz__ing" data-i="3" style="--i:3">${ing}</div>`;
  }

  /* =====================================================================
     MOTOR DE SCROLL
     ===================================================================== */
  const scrubs = $$('[data-scrub]');
  const progs = $$('[data-prog]');
  const speeds = $$('[data-speed]');
  const hero = $('#inicio');
  const progBar = $('.prog');
  const hdr = $('#hdr');
  const promos = $('#promos');
  const lvls = $$('.lvl');
  const steps = $$('.step');
  const themeMeta = $('meta[name="theme-color"]');
  let lastY = scrollY, velocity = 0, confettiDone = false;
  let galDX = 0;

  const hooks = {
    antojo(el, p) {
      const e = easeIO(clamp(p / .62));
      const t = clamp((p - .62) / .2);
      el.style.setProperty('--e', e.toFixed(4));
      el.style.setProperty('--t', t.toFixed(4));
      el.classList.toggle('is-text', t > .4);
    },
    anatomia(el, p) {
      if (!pz) return;
      const ex = p < .5 ? p / .5 : p < .9 ? 1 : 1 - .92 * ((p - .9) / .1);
      const flat = easeIO(clamp((p - .85) / .1));
      pz.style.setProperty('--ex', ex.toFixed(4));
      pz.style.setProperty('--flat', flat.toFixed(4));
      pz.style.setProperty('--rot', (p * 420).toFixed(2));
      const layer = (p < .08 || p > .9) ? -1 : p < .28 ? 0 : p < .42 ? 1 : p < .56 ? 2 : 3;
      if (pz.dataset.a !== String(layer)) pz.dataset.a = layer;
      const st = p < .28 ? 0 : p < .42 ? 1 : p < .56 ? 2 : 3;
      steps.forEach((s, i) => s.classList.toggle('is-on', i === st));
      el.classList.toggle('is-final', p > .92);
    }
  };
  const progHooks = {
    'como-pedir': p => howUpdate(clamp((p - .12) / .6)),
    eventos(p, el) {
      if (!confettiDone && el.getBoundingClientRect().top < innerHeight * .55) { confettiDone = true; confetti(); }
    }
  };

  function update() {
    const vh = innerHeight;
    const y = scrollY;
    const dy = y - lastY;
    lastY = y;
    velocity = lerp(velocity, Math.abs(dy), .2);

    // Barra de progreso
    const max = root.scrollHeight - vh;
    progBar.style.setProperty('--sp', (max > 0 ? clamp(y / max) : 0).toFixed(4));

    // Header: se oculta al bajar, reaparece al subir
    if (!body.classList.contains('menu-open')) {
      if (y > 240 && dy > 4) hdr.classList.add('hdr--hide');
      else if (dy < -4 || y < 240) hdr.classList.remove('hdr--hide');
    }

    // Tema nocturno
    if (promos) {
      const r = promos.getBoundingClientRect();
      const night = r.top < vh * .55 && r.bottom > vh * .45;
      if (night !== body.classList.contains('is-night')) {
        body.classList.toggle('is-night', night);
        if (themeMeta) themeMeta.setAttribute('content', night ? '#16100E' : '#FBF3E3');
      }
    }

    if (rm) return;

    // Hero
    if (hero) {
      const r = hero.getBoundingClientRect();
      if (r.bottom > -50) hero.style.setProperty('--hp', clamp(-r.top / (r.height * .9)).toFixed(4));
    }

    // Secciones con sticky (data-scrub)
    scrubs.forEach(el => {
      const r = el.getBoundingClientRect();
      const total = r.height - vh;
      if (total <= 0) return;
      const p = clamp(-r.top / total);
      if (el._p === undefined || Math.abs(el._p - p) > .0003) {
        el._p = p;
        el.style.setProperty('--p', p.toFixed(4));
        const h = hooks[el.id]; if (h) h(el, p);
      }
    });

    // Secciones con progreso simple (data-prog)
    progs.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh * .5 || r.top > vh * 1.5) return;
      const p = clamp((vh - r.top) / (vh + r.height));
      if (el._p === undefined || Math.abs(el._p - p) > .0003) {
        el._p = p;
        el.style.setProperty('--p', p.toFixed(4));
      }
      const h = progHooks[el.id]; if (h) h(p, el);
    });

    // Parallax (stickers del manifiesto)
    speeds.forEach(el => {
      const sc = el.closest('[data-scrub]');
      const sp = parseFloat(el.dataset.speed) || 0;
      const p = sc && sc._p !== undefined ? sc._p : .5;
      el.style.setProperty('--py', ((p - .5) * sp * 700).toFixed(1) + 'px');
    });

    // Tarjetas apiladas del menú
    for (let i = 0; i < lvls.length - 1; i++) {
      const rn = lvls[i + 1].getBoundingClientRect();
      const stick = 84 + (i + 1) * 20;
      const s = clamp((vh * .92 - rn.top) / (vh * .92 - stick));
      const cur = lvls[i];
      if (cur._s === undefined || Math.abs(cur._s - s) > .002) {
        cur._s = s; cur.style.setProperty('--s', s.toFixed(3));
      }
    }
  }

  function measure() {
    // Marquee
    marq.forEach(m => { m.gw = m.el.firstElementChild ? m.el.firstElementChild.offsetWidth : 0; });
    // Galería horizontal
    const gal = $('#galeria'), rail = $('#rail');
    if (gal && rail) {
      galDX = Math.max(0, rail.offsetWidth - innerWidth);
      gal.style.setProperty('--dx', galDX + 'px');
    }
    sizeParticles();
    howMeasure();
    dirty = true;
  }

  /* =====================================================================
     MARQUEE (cinta)
     ===================================================================== */
  const marq = $$('[data-marq]').map(el => ({ el, dir: +el.dataset.marq, pos: 0, gw: 0 }));
  function marqTick(dt) {
    if (rm) return;
    const sp = 70 + velocity * 14;
    marq.forEach(m => {
      if (!m.gw) return;
      m.pos = (m.pos + sp * dt) % m.gw;
      const x = m.dir > 0 ? -m.pos : m.pos - m.gw;
      m.el.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    });
  }

  /* =====================================================================
     PARTÍCULAS DEL HERO
     ===================================================================== */
  const cv = $('#parts');
  const ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  let pw = 0, ph = 0, heroVisible = true, parts = [], sprites = null;
  let pmx = 0, pmy = 0, pmxT = 0, pmyT = 0;

  function makeSprites() {
    const mk = fn => { const c = document.createElement('canvas'); c.width = c.height = 64; fn(c.getContext('2d')); return c; };
    const pep = mk(g => {
      const gr = g.createRadialGradient(24, 22, 4, 32, 32, 30);
      gr.addColorStop(0, '#E0432F'); gr.addColorStop(.6, '#B2201A'); gr.addColorStop(1, '#8C1612');
      g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 29, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(80,10,10,.55)';
      [[22, 22, 3], [40, 20, 2.6], [42, 40, 3.2], [22, 42, 2.4], [32, 31, 2.6]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); });
    });
    const leaf = mk(g => {
      g.translate(32, 32); g.rotate(-.5);
      g.fillStyle = '#3F7A3A'; g.beginPath(); g.ellipse(0, 0, 27, 13, 0, 0, 6.283); g.fill();
      g.strokeStyle = '#BFE3B0'; g.lineWidth = 2; g.beginPath(); g.moveTo(-24, 0); g.lineTo(22, 0); g.stroke();
      g.lineWidth = 1.2; [-10, 2, 12].forEach(x => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 7, -7); g.moveTo(x, 0); g.lineTo(x + 7, 7); g.stroke(); });
    });
    const crumb = mk(g => {
      g.translate(32, 32); g.rotate(.4);
      g.fillStyle = '#F4B22E'; g.beginPath(); g.roundRect ? g.roundRect(-12, -8, 24, 16, 6) : g.rect(-12, -8, 24, 16); g.fill();
      g.fillStyle = 'rgba(255,240,170,.8)'; g.fillRect(-8, -5, 10, 4);
    });
    return [pep, leaf, crumb];
  }

  function sizeParticles() {
    if (!cv || !ctx || rm || !hero) return;
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1.5 : 2);
    pw = hero.clientWidth; ph = hero.clientHeight;
    cv.width = pw * dpr; cv.height = ph * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    if (!cv || !ctx || rm) return;
    sprites = makeSprites();
    const N = innerWidth < 768 ? 14 : 28;
    const rnd = mulberry(21);
    parts = Array.from({ length: N }, (_, i) => ({
      k: i % 3, x: rnd() * 1200, y: rnd() * 900, s: 18 + rnd() * 30, z: .4 + rnd() * .9,
      vx: 10 + rnd() * 22, vy: 6 + rnd() * 18, ph: rnd() * 6.283, amp: 10 + rnd() * 26,
      r: rnd() * 6.283, vr: (rnd() - .5) * .8
    }));
    sizeParticles();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    }
    if (fine) {
      hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect();
        pmxT = (e.clientX - r.left) / r.width * 2 - 1;
        pmyT = (e.clientY - r.top) / r.height * 2 - 1;
      }, { passive: true });
    }
  }

  function drawParticles(t, dt) {
    if (!ctx || rm || !heroVisible || !pw) return;
    const hp = parseFloat(hero.style.getPropertyValue('--hp')) || 0;
    const boost = 1 + hp * 3;
    pmx = lerp(pmx, pmxT, .05); pmy = lerp(pmy, pmyT, .05);
    ctx.clearRect(0, 0, pw, ph);
    parts.forEach(p => {
      p.x += p.vx * p.z * dt * boost;
      p.y += p.vy * p.z * dt * boost;
      p.r += p.vr * dt;
      if (p.x > pw + 60) p.x = -60;
      if (p.y > ph + 60) p.y = -60;
      const ox = Math.sin(t * .001 + p.ph) * p.amp + pmx * 22 * p.z;
      const oy = Math.cos(t * .0008 + p.ph) * p.amp * .6 + pmy * 16 * p.z;
      ctx.save();
      ctx.globalAlpha = .55 + p.z * .35;
      ctx.translate(p.x + ox, p.y + oy);
      ctx.rotate(p.r);
      const s = p.s * p.z;
      ctx.drawImage(sprites[p.k], -s / 2, -s / 2, s, s);
      ctx.restore();
    });
  }

  /* =====================================================================
     INTERACCIONES: tilt, botones magnéticos, cursor
     ===================================================================== */
  function initPointerFX() {
    if (!fine) return;
    const tilt = $('#tilt');
    if (tilt && hero) {
      hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        tilt.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
        tilt.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg'); });
    }
    // Botones magnéticos
    $$('.btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * .25, dy = (e.clientY - (r.top + r.height / 2)) * .25;
        b.style.setProperty('--mx', clamp(dx, -12, 12).toFixed(1) + 'px');
        b.style.setProperty('--my', clamp(dy, -12, 12).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
    // Tilt de carteles
    $$('[data-tilt]').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = `perspective(900px) rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 10).toFixed(2)}deg)`;
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
    // Cursor
    const cur = document.createElement('div');
    cur.className = 'cursor'; cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<span>Pedir</span>';
    body.appendChild(cur);
    const label = cur.firstChild;
    let tx = -100, ty = -100, cx = -100, cy = -100;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; cur.classList.add('is-vis'); }, { passive: true });
    document.addEventListener('pointerover', e => {
      const t = e.target.closest && e.target.closest('[data-cursor]');
      if (t) {
        label.textContent = t.classList.contains('gf__btn') || t.classList.contains('antojo__frame') ? 'Ver' : 'Pedir';
        cur.classList.add('is-on');
      } else cur.classList.remove('is-on');
    });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-vis'));
    cursorTick = () => {
      cx = lerp(cx, tx, .2); cy = lerp(cy, ty, .2);
      cur.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
    };
  }
  let cursorTick = null;

  /* =====================================================================
     PROMOS: estrellas, luciérnagas, foquitos, chip de martes
     ===================================================================== */
  function initPromos() {
    const rnd = mulberry(99);
    const stars = $('#stars'), flies = $('#flies'), bulbs = $('#bulbs');
    if (stars) {
      let h = '';
      for (let i = 0; i < 46; i++) h += `<i style="left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * 70).toFixed(1)}%;--t:${(2 + rnd() * 4).toFixed(1)}s;--d:-${(rnd() * 5).toFixed(1)}s"></i>`;
      stars.innerHTML = h;
    }
    if (flies && !rm) {
      let h = '';
      for (let i = 0; i < 12; i++) h += `<i style="--x:${(rnd() * 96).toFixed(1)}%;--y:${(20 + rnd() * 70).toFixed(1)}%;--dx:${((rnd() - .5) * 160) | 0}px;--dy:${((rnd() - .5) * 140) | 0}px;--t:${(10 + rnd() * 10).toFixed(1)}s;--d:-${(rnd() * 12).toFixed(1)}s"></i>`;
      flies.innerHTML = h;
    }
    if (bulbs) {
      const NS = 'http://www.w3.org/2000/svg';
      const P0 = [0, 20], P1 = [800, 130], P2 = [1600, 20];
      const wire = document.createElementNS(NS, 'path');
      wire.setAttribute('class', 'wire'); wire.setAttribute('d', 'M0 20 Q 800 130 1600 20');
      bulbs.appendChild(wire);
      const N = 22;
      for (let i = 1; i < N; i++) {
        const t = i / N, u = 1 - t;
        const x = u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0];
        const y = u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1];
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'bulb');
        g.style.color = i % 2 ? '#F4B22E' : '#E5412F';
        g.innerHTML = `<rect x="${x - 3}" y="${y}" width="6" height="8" rx="1.5" fill="#0E0907"/><circle cx="${x}" cy="${y + 17}" r="9" fill="currentColor"/>`;
        bulbs.appendChild(g);
      }
    }
    const today = $('#today');
    if (today && new Date().getDay() === 2) today.hidden = false;
  }

  /* =====================================================================
     CONFETI DE MINI PEPPERONIS
     ===================================================================== */
  function confetti() {
    const box = $('#confetti');
    if (!box || rm) return;
    const rnd = Math.random;
    let h = '';
    for (let i = 0; i < 14; i++) {
      const s = 14 + rnd() * 16;
      h += `<i style="left:${(rnd() * 96).toFixed(1)}%;width:${s}px;height:${s}px;--dx:${((rnd() - .5) * 120) | 0}px;--d:${(rnd() * .9).toFixed(2)}s"></i>`;
    }
    box.innerHTML = h;
    setTimeout(() => { box.innerHTML = ''; }, 4800);
  }

  /* =====================================================================
     CÓMO PEDIR: trazo + moto
     ===================================================================== */
  let howLine = null, howSvg = null, howLen = 0, howP = 0;
  function howMeasure() {
    const wrap = $('#howWrap');
    if (!wrap) return;
    const h = $('.how__path--h', wrap), v = $('.how__path--v', wrap);
    howSvg = h && getComputedStyle(h).display !== 'none' ? h : v;
    howLine = howSvg ? $('.how__line', howSvg) : null;
    if (!howLine) return;
    howLen = howLine.getTotalLength();
    $$('.how__line', wrap).forEach(l => { l.style.strokeDasharray = '1 1'; });
    howUpdate(howP, true);
  }
  function howUpdate(p, force) {
    if (!howLine || !howSvg) return;
    if (!force && Math.abs(p - howP) < .0005) return;
    howP = p;
    $$('.how__line', $('#howWrap')).forEach(l => { l.style.strokeDashoffset = howSvg.contains(l) ? (1 - p) : 1; });
    const moto = $('#moto');
    if (!moto) return;
    moto.style.opacity = p < .01 ? 0 : 1;
    const wr = $('#howWrap').getBoundingClientRect();
    const sr = howSvg.getBoundingClientRect();
    const vb = howSvg.viewBox.baseVal;
    const kx = sr.width / vb.width, ky = sr.height / vb.height;
    const pt = howLine.getPointAtLength(p * howLen);
    const pt2 = howLine.getPointAtLength(Math.min(howLen, p * howLen + 2));
    const x = (sr.left - wr.left) + pt.x * kx, y = (sr.top - wr.top) + pt.y * ky;
    const dx = (pt2.x - pt.x) * kx, dy = (pt2.y - pt.y) * ky;
    let rot;
    if (howSvg.classList.contains('how__path--h')) {
      rot = Math.atan2(dy, dx) * 180 / Math.PI;
    } else {
      rot = clamp(dx * 14, -14, 14);
    }
    moto.style.transform = `translate3d(${(x - 32).toFixed(1)}px,${(y - 22).toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg)`;
  }

  /* =====================================================================
     ARMADOR DE PEDIDO
     ===================================================================== */
  const NIV = {
    basica: { n: 'Básica', p: CONFIG.PRECIOS.basica, s: ['Peperoni', 'Salchicha', 'Jamón'] },
    especialidad: { n: 'Especialidad', p: CONFIG.PRECIOS.especialidad, s: ['Hawaiana', 'Tocino', 'Chorizo', 'Champiñones'] },
    casa: { n: 'De la casa', p: CONFIG.PRECIOS.casa, s: ['La francesa', 'La de pastor combinada'] }
  };
  const arm = { niv: 'basica', sabor: 'Peperoni', orilla: false, qty: 1, envio: true, lines: [], total: 0 };

  function armTotals() {
    const sub = arm.lines.reduce((a, l) => a + (NIV[l.niv].p + (l.orilla ? CONFIG.ORILLA : 0)) * l.qty, 0);
    const env = arm.envio && arm.lines.length ? CONFIG.ENVIO : 0;
    return { sub, env, total: sub + env };
  }

  function armMessage() {
    const { env, total } = armTotals();
    const rows = arm.lines.map(l => {
      const price = (NIV[l.niv].p + (l.orilla ? CONFIG.ORILLA : 0)) * l.qty;
      return `• ${l.qty} × ${NIV[l.niv].n}: ${l.sabor}${l.orilla ? ' con orilla rellena de queso' : ''} (${money(price)})`;
    });
    let m = 'Hola Pizzería Snorlax, quiero hacer este pedido:\n' + rows.join('\n');
    if (env) m += `\nServicio a domicilio: +${money(env)}`;
    m += `\nTotal aproximado: ${money(total)}`;
    const n = ($('#aNombre').value || '').trim(), d = ($('#aDir').value || '').trim();
    if (n) m += `\nNombre: ${n}`;
    if (d) m += `\nDirección: ${d}`;
    return m;
  }

  function animateTotal(el, from, to) {
    if (!hasAnime() || rm) { el.textContent = money(to); return; }
    const o = { v: from };
    anime({
      targets: o, v: to, round: 1, duration: 700, easing: 'easeOutExpo',
      update: () => { el.textContent = money(o.v); },
      complete: () => { el.textContent = money(to); }
    });
    setTimeout(() => { el.textContent = money(armTotals().total); }, 1000);
  }

  function renderTicket() {
    const ul = $('#tkLines'), empty = $('#tkEmpty'), env = $('#tkEnv'), totEl = $('#tkTotal'), send = $('#btnSend');
    ul.textContent = '';
    arm.lines.forEach((l, idx) => {
      const li = document.createElement('li');
      const price = (NIV[l.niv].p + (l.orilla ? CONFIG.ORILLA : 0)) * l.qty;
      const d = document.createElement('span');
      const a = document.createElement('span'); a.className = 'tl__d'; a.textContent = `${l.qty} × ${NIV[l.niv].n} · ${l.sabor}`;
      d.appendChild(a);
      if (l.orilla) { const x = document.createElement('span'); x.className = 'tl__x'; x.textContent = `+ orilla rellena de queso (+${money(CONFIG.ORILLA)} c/u)`; d.appendChild(x); }
      const p = document.createElement('span'); p.className = 'tl__p'; p.textContent = money(price);
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Quitar ${l.sabor}`); b.textContent = '×';
      b.addEventListener('click', () => { arm.lines.splice(idx, 1); renderTicket(); });
      li.append(d, p, b); ul.appendChild(li);
    });
    empty.hidden = arm.lines.length > 0;
    const t = armTotals();
    env.hidden = !t.env;
    animateTotal(totEl, arm.total, t.total);
    arm.total = t.total;
    const has = arm.lines.length > 0;
    send.setAttribute('aria-disabled', String(!has));
    if (CONFIG.WHATSAPP) send.href = has ? waURL(armMessage()) : '#pedido';
    send.target = has ? '_blank' : '';
    const note = $('#fArm'); if (note) note.hidden = !has;
  }

  function renderChips() {
    const box = $('#chipsSabor');
    box.textContent = '';
    NIV[arm.niv].s.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio'); b.style.setProperty('--k', i);
      b.setAttribute('aria-checked', String(s === arm.sabor)); b.textContent = s;
      b.addEventListener('click', () => { arm.sabor = s; $$('button', box).forEach(x => x.setAttribute('aria-checked', String(x === b))); });
      box.appendChild(b);
    });
  }

  function fly() {
    const from = $('#btnAdd').getBoundingClientRect(), to = $('#ticket').getBoundingClientRect();
    const tk = $('#ticket');
    const done = () => { tk.classList.remove('pop'); void tk.offsetWidth; tk.classList.add('pop'); setTimeout(() => tk.classList.remove('pop'), 600); };
    if (rm || !('animate' in Element.prototype)) { done(); return; }
    const f = document.createElement('i'); f.className = 'fly';
    f.style.left = (from.left + from.width / 2 - 13) + 'px'; f.style.top = (from.top + from.height / 2 - 13) + 'px';
    body.appendChild(f);
    const dx = (to.left + to.width / 2) - (from.left + from.width / 2), dy = (to.top + 60) - (from.top + from.height / 2);
    const a = f.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * .5}px,${dy * .5 - 80}px) scale(1.3)`, opacity: 1, offset: .5 },
      { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: .8 }
    ], { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)' });
    a.onfinish = () => { f.remove(); done(); };
    setTimeout(() => f.remove(), 1200);
  }

  function initArmador() {
    const seg = $('#segNivel'); if (!seg) return;
    $$('button', seg).forEach(b => {
      const n = NIV[b.dataset.niv]; if (n) $('span', b).textContent = money(n.p);
      b.addEventListener('click', () => {
        arm.niv = b.dataset.niv; arm.sabor = NIV[arm.niv].s[0];
        $$('button', seg).forEach(x => x.setAttribute('aria-checked', String(x === b)));
        renderChips();
      });
    });
    $('#tgOrilla').addEventListener('change', e => { arm.orilla = e.target.checked; });
    $('#tgEnvio').addEventListener('change', e => { arm.envio = e.target.checked; renderTicket(); });
    $('#qMenos').addEventListener('click', () => { arm.qty = Math.max(1, arm.qty - 1); $('#qVal').textContent = arm.qty; });
    $('#qMas').addEventListener('click', () => { arm.qty = Math.min(20, arm.qty + 1); $('#qVal').textContent = arm.qty; });
    $('#btnAdd').addEventListener('click', () => {
      const ex = arm.lines.find(l => l.niv === arm.niv && l.sabor === arm.sabor && l.orilla === arm.orilla);
      if (ex) ex.qty = Math.min(40, ex.qty + arm.qty); else arm.lines.push({ niv: arm.niv, sabor: arm.sabor, orilla: arm.orilla, qty: arm.qty });
      renderTicket(); fly();
    });
    ['#aNombre', '#aDir'].forEach(s => $(s).addEventListener('input', () => { if (arm.lines.length && CONFIG.WHATSAPP) $('#btnSend').href = waURL(armMessage()); }));
    $('#btnSend').addEventListener('click', e => { if ($('#btnSend').getAttribute('aria-disabled') === 'true') e.preventDefault(); });
    renderChips();
    renderTicket();
  }

  /* =====================================================================
     FORMULARIO DE CONTACTO
     ===================================================================== */
  function initForm() {
    const f = $('#form'); if (!f) return;
    const err = $('#fErr'), nom = $('#fNombre');
    nom.addEventListener('input', () => { nom.classList.remove('is-bad'); err.textContent = ''; });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const nombre = nom.value.trim(), tipo = $('#fTipo').value, msg = $('#fMsg').value.trim(), dir = $('#fDir').value.trim();
      if (!nombre) { nom.classList.add('is-bad'); err.textContent = 'Dinos tu nombre para saber a quién atender.'; nom.focus(); return; }
      if (tipo === 'Pedir pizza' && !msg && !arm.lines.length) {
        err.textContent = 'Cuéntanos qué pizza se te antoja o agrégala en el armador de pedidos.'; $('#fMsg').focus(); return;
      }
      if (!CONFIG.WHATSAPP) { err.textContent = 'El envío por WhatsApp no está disponible por ahora.'; return; }
      let m = `Hola Pizzería Snorlax, soy ${nombre}. ${tipo === 'Pedir pizza' ? 'Quiero pedir pizza.' : tipo === 'Cotizar un evento' ? 'Quiero cotizar un evento.' : 'Tengo una duda.'}`;
      if (msg) m += `\n${msg}`;
      if (arm.lines.length) m += '\n\nMi pedido del armador:\n' + armMessage().split('\n').slice(1).join('\n');
      if (dir) m += `\nDirección o referencia: ${dir}`;
      err.textContent = '';
      const w = window.open(waURL(m), '_blank', 'noopener');
      if (!w) location.href = waURL(m);
    });
  }

  /* =====================================================================
     PREGUNTAS (acordeón animado)
     ===================================================================== */
  function initFaq() {
    $$('.qa').forEach(d => {
      const s = $('summary', d), a = $('.qa__a', d);
      s.addEventListener('click', e => {
        if (rm || !a.animate) return;
        e.preventDefault();
        if (d.open) {
          const an = a.animate([{ height: a.offsetHeight + 'px' }, { height: '0px' }], { duration: 320, easing: 'ease' });
          an.onfinish = () => { d.open = false; };
        } else {
          d.open = true;
          const h = a.offsetHeight;
          a.animate([{ height: '0px' }, { height: h + 'px' }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
        }
      });
    });
  }

  /* =====================================================================
     LIGHTBOX
     ===================================================================== */
  function initLightbox() {
    const lb = $('#lb'); if (!lb) return;
    const items = $$('.gf__btn');
    const img = $('#lbImg'), cap = $('#lbCap'), x = $('#lbX'), pv = $('#lbP'), nx = $('#lbN');
    let i = 0, last = null;
    const show = n => {
      i = (n + items.length) % items.length;
      const b = items[i], im = $('img', b);
      img.src = im.currentSrc || im.src; img.alt = im.alt;
      img.style.maxWidth = b.dataset.max ? `min(${b.dataset.max}px,92vw)` : '';
      cap.textContent = $('figcaption', b.parentElement).textContent;
    };
    const open = n => {
      last = document.activeElement; show(n);
      lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
      if (lenis) lenis.stop(); else root.classList.add('is-loading');
      x.focus();
    };
    const close = () => {
      lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true');
      if (lenis) lenis.start(); else root.classList.remove('is-loading');
      if (last) last.focus();
    };
    items.forEach((b, n) => b.addEventListener('click', () => open(n)));
    x.addEventListener('click', close); pv.addEventListener('click', () => show(i - 1)); nx.addEventListener('click', () => show(i + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(i - 1);
      else if (e.key === 'ArrowRight') show(i + 1);
      else if (e.key === 'Tab') {
        const f = [x, pv, nx], idx = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(idx + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    let sx = 0;
    lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* =====================================================================
     BUCLE ÚNICO
     ===================================================================== */
  let lastT = performance.now();
  function loop(t) {
    const dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
    if (lenis) lenis.raf(t);
    if (dirty || scrollY !== lastY) { dirty = false; safe(update); geoReveal(); }
    else velocity = lerp(velocity, 0, .1);
    marqTick(dt);
    drawParticles(t, dt);
    if (cursorTick) cursorTick();
    requestAnimationFrame(loop);
  }

  /* =====================================================================
     ARRANQUE
     ===================================================================== */
  function init() {
    safe(setupWhatsApp);
    safe(() => { if (hasAnime() && !rm) { splitLetters(); root.classList.add('anime-ok'); } });
    safe(runLoader);
    safe(initLenis);
    safe(initNav);
    safe(initWords);
    safe(buildPizza);
    safe(initReveals);
    safe(initParticles);
    safe(initPointerFX);
    safe(initPromos);
    safe(initArmador);
    safe(initForm);
    safe(initFaq);
    safe(initLightbox);
    safe(measure);
    // Activa los estados «pegajosos» solo cuando el motor ya está listo
    if (!rm) root.classList.add('enh');
    addEventListener('scroll', () => { dirty = true; }, { passive: true });
    addEventListener('resize', () => { safe(measure); geoReveal(); });
    addEventListener('load', () => { safe(measure); dirty = true; setTimeout(() => { safe(measure); geoReveal(); }, 600); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { safe(measure); });
    document.addEventListener('visibilitychange', () => { lastT = performance.now(); });
    safe(update);
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
