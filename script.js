/* ==========================================================================
   KuroFlow · Interacciones de la landing
   - Revelado con IntersectionObserver (sin listeners de scroll pesados)
   - Simulador animado del flujo Gmail → Gemini → Drive → Sheets
   - Calculadora de ROI
   - Envío del formulario a Web3Forms
   ========================================================================== */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reducedMotion ? 0 : ms));
  const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
  const num = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' });
  const dec = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

  /* ─── Nav con borde al hacer scroll ─────────────────────────────────── */
  const nav = $('#nav');
  const sentinel = document.createElement('div');
  sentinel.style.cssText = 'position:absolute;top:0;height:1px;width:1px;';
  document.body.prepend(sentinel);
  new IntersectionObserver(([e]) => nav.classList.toggle('is-scrolled', !e.isIntersecting)).observe(sentinel);

  /* ─── Revelado progresivo ───────────────────────────────────────────── */
  const revealEls = $$('.reveal');
  const gsapReady = !!(window.gsap && window.ScrollTrigger) && !reducedMotion;
  if (gsapReady) {
    /* anim.js se encarga del revelado con GSAP */
  } else if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const siblings = $$('.reveal', entry.target.parentElement);
        const delay = Math.max(0, siblings.indexOf(entry.target)) * 70;
        entry.target.style.transitionDelay = `${Math.min(delay, 350)}ms`;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* ─── Simulador ─────────────────────────────────────────────────────── */
  const sim = {
    btn: $('#simRun'),
    steps: $$('.sim__steps li'),
    mail: $('#mailNew'),
    tag: $('#mailTag'),
    scan: $('#scan'),
    json: $('#jsonOut'),
    t4: $('#treeT4'),
    file: $('#treeFile'),
    row: $('#sheetNew'),
    log: $('#simLog'),
    running: false
  };

  const SAMPLE = {
    fecha: '2026-11-14',
    proveedor: 'Iberdrola Clientes S.A.U.',
    nif_cif: 'A95758389',
    numero_factura: '21251114030088',
    base_imponible: 120.00,
    iva_porcentaje: 21,
    iva_importe: 25.20,
    total: 145.20,
    categoria: 'Suministros'
  };

  const setStep = (n) => {
    sim.steps.forEach((li, i) => {
      li.classList.toggle('is-done', i < n - 1);
      li.classList.toggle('is-active', i === n - 1);
    });
  };
  const log = (text) => { sim.log.textContent = text; };

  const resetSim = () => {
    sim.steps.forEach(li => li.classList.remove('is-active', 'is-done'));
    sim.mail.classList.remove('is-in', 'is-reading');
    sim.tag.textContent = 'Procesar-Factura';
    sim.tag.classList.remove('is-done');
    sim.scan.classList.remove('is-on');
    sim.json.innerHTML = '<span class="code__placeholder">// Esperando factura…</span>';
    sim.t4.classList.remove('is-hl');
    sim.file.classList.remove('is-in');
    sim.row.classList.remove('is-in', 'is-settled');
  };

  // Colorea el JSON para la vista "código"
  const highlight = (json) => json
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/("[^"]+")(\s*:)/g, '<span class="k">$1</span>$2')
    .replace(/:\s*("[^"]*")/g, ': <span class="s">$1</span>')
    .replace(/:\s*(-?\d+(\.\d+)?)/g, ': <span class="n">$1</span>');

  const typeJSON = async (obj) => {
    const full = JSON.stringify(obj, null, 2)
      .replace(/("(?:base_imponible|iva_importe|total)": )(\d+(?:\.\d+)?)/g,
        (_, k, v) => k + Number(v).toFixed(2));
    if (reducedMotion) { sim.json.innerHTML = highlight(full); return; }
    const lines = full.split('\n');
    let shown = '';
    for (const line of lines) {
      shown += (shown ? '\n' : '') + line;
      sim.json.innerHTML = highlight(shown) + '<span class="caret"></span>';
      await wait(110);
    }
    sim.json.innerHTML = highlight(full);
  };

  const runSim = async () => {
    if (sim.running) return;
    sim.running = true;
    sim.btn.disabled = true;
    sim.btn.textContent = 'Procesando…';
    resetSim();
    await wait(200);

    setStep(1);
    log('Nuevo correo con PDF y etiqueta «Procesar-Factura» detectado.');
    sim.mail.classList.add('is-in');
    await wait(1100);

    setStep(2);
    log('Enviando factura_2026-11.pdf (Base64) a Gemini Flash…');
    sim.mail.classList.add('is-reading');
    sim.scan.classList.remove('is-on'); void sim.scan.offsetWidth; // reinicia animación
    sim.scan.classList.add('is-on');
    await wait(2200);

    setStep(3);
    log('Respuesta JSON recibida. Validando base + IVA = total…');
    await typeJSON(SAMPLE);
    await wait(500);
    log('✓ 120,00 + 25,20 = 145,20 €. Cuadra.');
    await wait(900);

    setStep(4);
    log('Guardando en Drive → KuroFlow/Facturas_2026/T4/');
    sim.t4.classList.add('is-hl');
    sim.file.classList.add('is-in');
    await wait(1200);

    setStep(5);
    log('Añadiendo fila al libro de facturas en Google Sheets…');
    sim.row.classList.add('is-in');
    await wait(900);

    sim.tag.textContent = 'Factura-Procesada';
    sim.tag.classList.add('is-done');
    sim.steps.forEach(li => { li.classList.remove('is-active'); li.classList.add('is-done'); });
    log('Completado en 7,8 s. Etiqueta cambiada a «Factura-Procesada».');
    await wait(1600);
    sim.row.classList.add('is-settled');

    sim.running = false;
    sim.btn.disabled = false;
    sim.btn.textContent = '↻ Repetir simulación';
  };

  sim.btn?.addEventListener('click', runSim);
  window.KuroFlow = { runSim, isSimRunning: () => sim.running, simStarted: () => sim.btn?.textContent.includes('Repetir') || sim.running };

  /* ─── Calculadora de ROI ────────────────────────────────────────────── */
  const MIN_MANUAL = 6;     // minutos por factura a mano
  const MIN_KUROFLOW = 1;   // minutos de revisión con KuroFlow
  const PRO_PRICE = 590;    // precio plan Pyme Pro

  const rInv = $('#rInvoices');
  const rCost = $('#rCost');

  const paintRange = (input) => {
    const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty('--fill', `${pct}%`);
  };

  // Números que «ruedan» hasta su valor (solo transform-free: cambia texto, sin layout pesado)
  const tweenText = (el, to, fmt) => {
    if (!el) return;
    if (!window.gsap || reducedMotion) { el.textContent = fmt(to); return; }
    const state = el._kf || (el._kf = { v: to });
    window.gsap.to(state, { v: to, duration: 0.6, ease: 'power3.out', overwrite: true,
      onUpdate: () => { el.textContent = fmt(state.v); } });
  };

  const calcROI = () => {
    const invoices = Number(rInv.value);
    const cost = Number(rCost.value);
    const hours = (invoices * 12 * (MIN_MANUAL - MIN_KUROFLOW)) / 60;
    const euros = hours * cost;
    const monthlySaving = euros / 12;
    const payback = monthlySaving > 0 ? PRO_PRICE / monthlySaving : Infinity;

    $('#rInvoicesOut').textContent = num.format(invoices);
    $('#rCostOut').textContent = `${cost} €`;
    tweenText($('#rHours'), hours, v => `${num.format(v)} h`);
    tweenText($('#rEuros'), euros, v => eur.format(v));
    $('#rPayback').textContent = payback < 1
      ? 'menos de 1 mes'
      : `${dec.format(payback)} ${payback < 1.05 ? 'mes' : 'meses'}`;
    [rInv, rCost].forEach(paintRange);
  };

  if (rInv && rCost) {
    [rInv, rCost].forEach(el => el.addEventListener('input', calcROI));
    calcROI();
  }

  /* ─── Botones de plan → preselección en el formulario ───────────────── */
  $$('[data-plan]').forEach(btn => btn.addEventListener('click', () => {
    const select = $('#fPlan');
    if (select) select.value = btn.dataset.plan;
  }));

  /* ─── Formulario (Web3Forms) ────────────────────────────────────────── */
  const form = $('#contactForm');
  const status = $('#fStatus');
  const submit = $('#fSubmit');

  const setStatus = (msg, type) => {
    status.textContent = msg;
    status.className = 'form__status' + (type ? ` is-${type}` : '');
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validación nativa con feedback accesible
    let firstInvalid = null;
    $$('input[required], textarea[required]', form).forEach(el => {
      const valid = el.checkValidity();
      el.setAttribute('aria-invalid', String(!valid));
      if (!valid && !firstInvalid) firstInvalid = el;
    });
    if (firstInvalid) {
      setStatus('Revisa los campos marcados.', 'error');
      firstInvalid.focus();
      return;
    }

    const key = form.querySelector('[name="access_key"]').value;
    if (!key || key === 'TU_ACCESS_KEY') {
      setStatus('Formulario en modo demo: falta configurar la clave de Web3Forms.', 'error');
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Enviando…';
    setStatus('');

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Error de envío');
      form.reset();
      setStatus('¡Recibido! Te escribimos en 24–48 h con tu auditoría.', 'ok');
    } catch (err) {
      setStatus('No se pudo enviar. Inténtalo de nuevo o escríbenos por email.', 'error');
    } finally {
      submit.disabled = false;
      submit.textContent = 'Solicitar auditoría gratuita';
    }
  });

  /* ─── Año del footer ────────────────────────────────────────────────── */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
