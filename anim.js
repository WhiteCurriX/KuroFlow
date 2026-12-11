/* ==========================================================================
   KuroFlow · Animaciones (GSAP + ScrollTrigger)
   Reglas de rendimiento:
   - Solo se animan transform y opacity (nada de width, top, filter…).
   - Una única sección fijada (pin) y solo en escritorio.
   - Revelados agrupados con ScrollTrigger.batch (pocos triggers).
   - gsap.matchMedia: móvil más ligero; con "reducir movimiento", nada.
   Si GSAP no carga, script.js usa su revelado simple con IntersectionObserver.
   ========================================================================== */
(() => {
  'use strict';
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('gsap');
  gsap.defaults({ ease: 'power3.out', duration: 0.9 });

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ─── Utilidad: partir un título en palabras (accesible) ─────────────── */
  const splitWords = (el) => {
    if (el.dataset.split) return $$('.wi', el);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const walk = (node) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
            const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
            w.appendChild(wi); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) {
          walk(n);
        }
      });
    };
    walk(el);
    el.dataset.split = '1';
    return $$('.wi', el);
  };

  /* Elementos .reveal parten ocultos por CSS (.js .reveal); aquí GSAP los muestra */
  const show = (targets, vars = {}) => gsap.fromTo(targets,
    { autoAlpha: 0, y: 32 },
    { autoAlpha: 1, y: 0, stagger: 0.08, clearProps: 'transform', ...vars });

  const mm = gsap.matchMedia();

  mm.add({
    desktop: '(min-width: 821px)',
    mobile: '(max-width: 820px)'
  }, (ctx) => {
    const { desktop } = ctx.conditions;

    /* ─── 1. Barra de progreso de lectura ─────────────────────────────── */
    gsap.to('.scroll-progress', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.3 }
    });

    /* ─── 2. Hero: entrada al cargar ──────────────────────────────────── */
    const heroTitle = $('.hero__title');
    const heroWords = splitWords(heroTitle);
    gsap.set(heroTitle, { autoAlpha: 1 });
    const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
    intro
      .fromTo('.eyebrow', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.6 })
      .fromTo(heroWords, { yPercent: 110, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1, stagger: 0.035 }, '-=0.3')
      .fromTo('.hero__lead', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8 }, '-=0.6')
      .fromTo('.hero__cta', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8 }, '-=0.6')
      .fromTo('.hero__stats', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8 }, '-=0.6')
      .fromTo('.hero__grid', { opacity: 0 }, { opacity: 1, duration: 1.4, ease: 'power2.out' }, 0)
      .fromTo('.hero__glow', { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'power2.out' }, 0);

    // Contador de las cifras clave (48 h, < 1 min…)
    $$('.hero__stats strong').forEach((el, i) => {
      const m = el.textContent.match(/\d+/);
      if (!m || m[0] === '0') return;
      const target = +m[0], o = { v: 0 };
      const tpl = el.textContent;
      intro.to(o, {
        v: target, duration: 1.2, ease: 'power2.out',
        onUpdate: () => { el.textContent = tpl.replace(m[0], Math.round(o.v)); }
      }, 0.9 + i * 0.1);
    });

    // Hero: parallax suave al salir (scrub)
    const heroOut = gsap.timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    heroOut
      .to('.hero__inner', { yPercent: desktop ? -12 : -6, opacity: 0.25, ease: 'none' }, 0)
      .to('.hero__grid', { yPercent: 18, ease: 'none' }, 0)
      .to('.hero__glow', { yPercent: 40, xPercent: -10, scale: 1.25, ease: 'none' }, 0);

    /* ─── 3. Recorrido de la factura (fijado en escritorio) ───────────── */
    const flow = $('.flow');
    const nodes = $$('.flow__node');
    const setActive = (p) => {
      const idx = Math.min(nodes.length - 1, Math.floor(p * nodes.length * 0.999));
      nodes.forEach((n, i) => n.classList.toggle('is-on', i <= idx));
    };

    if (desktop) {
      const track = $('.flow__track');
      const doc = $('.flow__doc');
      const travel = () => track.clientWidth - doc.offsetWidth;
      gsap.set(doc, { x: 0 });
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: flow,
          start: 'top top',
          end: '+=160%',
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (st) => setActive(st.progress)
        }
      });
      tl.to('.flow__fill', { scaleX: 1 }, 0)
        .to(doc, { x: () => travel() }, 0)
        .fromTo(doc, { rotate: -6 }, { rotate: 6, ease: 'sine.inOut' }, 0);
      setActive(0);
    } else {
      // Móvil: sin pin; la línea crece y cada paso se enciende al llegar
      gsap.fromTo('.flow__fill', { scaleY: 0, scaleX: 1 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: '.flow__track', start: 'top 70%', end: 'bottom 60%', scrub: true }
      });
      nodes.forEach(n => ScrollTrigger.create({
        trigger: n, start: 'top 65%',
        onEnter: () => n.classList.add('is-on'),
        onLeaveBack: () => n.classList.remove('is-on')
      }));
    }

    /* ─── 4. Títulos de sección: palabras que suben desde una máscara ─── */
    $$('.section__head h2.split').forEach(h => {
      const words = splitWords(h);
      gsap.fromTo(words, { yPercent: 110 }, {
        yPercent: 0, duration: 0.9, stagger: 0.04, ease: 'power4.out',
        scrollTrigger: { trigger: h, start: 'top 85%', once: true }
      });
    });

    /* ─── 5. Revelados agrupados (pocos triggers, alto rendimiento) ───── */
    const heroReveals = new Set($$('.hero .reveal'));
    const revealTargets = $$('.reveal').filter(el => !heroReveals.has(el) && !el.matches('.plan, .feature'));
    ScrollTrigger.batch(revealTargets, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => show(batch)
    });

    // Tarjetas "Cómo funciona": cascada con leve giro 3D
    ScrollTrigger.batch('.feature', {
      start: 'top 85%', once: true,
      onEnter: (b) => gsap.fromTo(b,
        { autoAlpha: 0, y: 40, rotateX: -12, transformPerspective: 800, transformOrigin: '50% 100%' },
        { autoAlpha: 1, y: 0, rotateX: 0, stagger: 0.1, duration: 1, clearProps: 'transform' })
    });

    // Planes: suben escalonados; el destacado aterriza el último con más presencia
    ScrollTrigger.create({
      trigger: '.plans', start: 'top 80%', once: true,
      onEnter: () => {
        gsap.fromTo('.plan:not(.plan--featured)', { autoAlpha: 0, y: 60 },
          { autoAlpha: 1, y: 0, stagger: 0.12, duration: 1, clearProps: 'transform' });
        gsap.fromTo('.plan--featured', { autoAlpha: 0, y: 90, scale: 0.94 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 1.2, delay: 0.15, ease: 'expo.out', clearProps: 'transform' });
      }
    });

    /* ─── 6. Demo: se pone en marcha sola al verla (una vez) ──────────── */
    ScrollTrigger.create({
      trigger: '.sim', start: 'top 65%', once: true,
      onEnter: () => {
        const kf = window.KuroFlow;
        if (kf && !kf.simStarted()) setTimeout(() => kf.runSim(), 400);
      }
    });

    /* ─── 7. Calculadora: las tarjetas de resultado entran en cascada ─── */
    ScrollTrigger.create({
      trigger: '.roi', start: 'top 80%', once: true,
      onEnter: () => gsap.fromTo('.roi__card', { autoAlpha: 0, x: 40 },
        { autoAlpha: 1, x: 0, stagger: 0.12, duration: 0.9, clearProps: 'transform' })
    });

    /* ─── 8. Botones principales magnéticos (solo ratón) ──────────────── */
    if (desktop && window.matchMedia('(pointer: fine)').matches) {
      $$('.btn--primary').forEach(btn => {
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3' });
        const move = (e) => {
          const r = btn.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
        };
        const leave = () => { xTo(0); yTo(0); };
        btn.addEventListener('pointermove', move);
        btn.addEventListener('pointerleave', leave);
        ctx.add(() => () => { btn.removeEventListener('pointermove', move); btn.removeEventListener('pointerleave', leave); });
      });
    }

    return () => { $$('.flow__node').forEach(n => n.classList.remove('is-on')); };
  });

  /* Recalcular posiciones cuando cargan fuentes e imágenes */
  const refresh = () => ScrollTrigger.refresh();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener('load', refresh, { once: true });
})();
