// Trust Wealth — page interactions (no dependencies).
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* split headings marked .words into word spans for the staggered reveal */
  document.querySelectorAll('.words').forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = part;
            s.style.transitionDelay = (0.06 * i++) + 's';
            frag.append(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('w')) {
          if (n.children.length === 0 && n.textContent.trim().length < 3) {
            n.classList.add('w'); n.style.transitionDelay = (0.06 * i++) + 's';
          } else walk(n);
        }
      });
    };
    walk(el);
  });

  /* reveal on scroll */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  document.querySelectorAll('[data-reveal], .words, .scape, .bigimg, .step, .frow__v, [data-io]').forEach((el) => io.observe(el));

  /* mobile menu */
  const nav = document.querySelector('.nav');
  const burger = document.querySelector('.nav__burger');
  if (burger) burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('.nav__sheet a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('is-open')));

  /* hero video: play when visible, pause off-screen */
  const hv = document.querySelector('.hero__man video');
  if (hv) {
    if (reduce) { hv.removeAttribute('autoplay'); hv.pause(); }
    else new IntersectionObserver(([e]) => { e.isIntersecting ? hv.play().catch(() => {}) : hv.pause(); }).observe(hv);
  }

  /* auto-advancing tabs */
  document.querySelectorAll('[data-tabs]').forEach((root) => {
    const tabs = [...root.querySelectorAll('.tab')];
    const panels = [...root.querySelectorAll('.panel')];
    const bar = root.querySelector('.tabs');
    const DUR = 8000;
    let idx = 0, timer, visible = false;
    bar.style.setProperty('--dur', DUR + 'ms');
    const show = (i, user) => {
      idx = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        t.classList.toggle('on', k === idx);
        t.setAttribute('aria-selected', k === idx);
        const fill = t.querySelector('i'); // restart the progress animation
        fill.style.animation = 'none'; void fill.offsetWidth; fill.style.animation = '';
      });
      panels.forEach((p, k) => p.classList.toggle('on', k === idx));
      if (user) tabs[idx].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      schedule();
    };
    const schedule = () => { clearTimeout(timer); if (visible && !reduce && !bar.classList.contains('paused')) timer = setTimeout(() => show(idx + 1), DUR); };
    tabs.forEach((t, k) => t.addEventListener('click', () => show(k, true)));
    root.addEventListener('mouseenter', () => { bar.classList.add('paused'); clearTimeout(timer); });
    root.addEventListener('mouseleave', () => { bar.classList.remove('paused'); show(idx); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }, { threshold: 0.3 }).observe(root);
    show(0);
  });

  /* faq */
  document.querySelectorAll('.qa button').forEach((b) => b.addEventListener('click', () => {
    const qa = b.closest('.qa');
    const open = !qa.classList.contains('open');
    qa.classList.toggle('open', open);
    b.setAttribute('aria-expanded', open);
  }));

  /* count-up numbers */
  const cio = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, to = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now(), d = 1600;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / d), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => cio.observe(el));

  /* journey timeline gold fill follows scroll */
  const tl = document.querySelector('.tl');
  if (tl) {
    const fill = tl.querySelector('.tl__fill');
    const upd = () => {
      const r = tl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
      fill.style.height = (p * (r.height - 16)) + 'px';
    };
    addEventListener('scroll', upd, { passive: true }); upd();
  }

  /* retirement projection demo (illustrative only) */
  document.querySelectorAll('[data-proj]').forEach((box) => {
    const input = box.querySelector('input');
    const out = box.querySelector('[data-proj-out]');
    const pct = box.querySelector('[data-proj-pct]');
    const path = box.querySelector('.ln'), area = box.querySelector('.area');
    const W = 400, H = 170, TARGET = 520000;
    const draw = () => {
      const monthly = +input.value; let pot = 86000; const pts = [];
      for (let y = 0; y <= 20; y++) { pts.push(pot); pot = pot * 1.05 + monthly * 12; }
      const max = 900000;
      const xy = pts.map((v, i) => [i / 20 * W, H - Math.min(v, max) / max * H]);
      const d = xy.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      path.setAttribute('d', d);
      area.setAttribute('d', d + ` L ${W} ${H} L 0 ${H} Z`);
      const end = pts[20];
      out.textContent = '£' + Math.round(end / 1000).toLocaleString('en-GB') + 'k';
      pct.textContent = Math.min(100, Math.round(end / TARGET * 100)) + '% of target';
      box.querySelector('[data-proj-m]').textContent = '£' + monthly.toLocaleString('en-GB') + '/mo';
    };
    input.addEventListener('input', draw); draw();
  });

  /* contact form — not yet connected to a mail service */
  document.querySelectorAll('form[data-demo]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    f.classList.add('sent');
    f.querySelector('.form__ok').focus();
  }));

  /* current year */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();

/* ===== Pension calculator ===== */
(function () {
  var A = { growth: 0.05, charge: 0.0075, inflation: 0.025, spWeekly: 241.30 };
  // Real net growth per year in today's money (MoneyHelper method)
  var REAL = (1 + A.growth - A.charge) / (1 + A.inflation) - 1;
  // Illustrative level single-life annuity rate by age at purchase
  function annuityRate(age) { return 0.065 + (age - 60) * 0.0015; }
  // Simplified from the current-law timetable using age today
  function statePensionAge(age) { return age >= 66 ? 66 : age >= 50 ? 67 : 68; }

  function estimate(v) {
    var years = Math.max(0, v.retireAge - v.age);
    var f = Math.pow(1 + REAL, years);
    var potAtRet = v.pot * f + (v.monthly * 12) * (REAL === 0 ? years : (f - 1) / REAL);
    var lump = potAtRet * v.lumpPct / 100;
    var rate = annuityRate(v.retireAge);
    var potWeekly = (potAtRet - lump) * rate / 52;
    var spa = statePensionAge(v.age);
    return { years: years, potAtRet: potAtRet, lump: lump, rate: rate, potWeekly: potWeekly, spa: spa, spWeekly: A.spWeekly, total: potWeekly + A.spWeekly };
  }

  function $(id) { return document.getElementById(id); }
  function gbp(n, dp) {
    dp = dp || 0;
    return "\u00A3" + n.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp });
  }
  var inputs = ["pc-pot", "pc-contrib", "pc-age", "pc-ret", "pc-lump"].map($);
  if (inputs.some(function (el) { return !el; })) return;

  function paint(el) {
    el.style.setProperty("--p", ((el.value - el.min) / (el.max - el.min) * 100) + "%");
  }

  function render() {
    inputs.forEach(paint);
    var v = { pot: +$("pc-pot").value, monthly: +$("pc-contrib").value, age: +$("pc-age").value, retireAge: +$("pc-ret").value, lumpPct: +$("pc-lump").value };
    if (v.retireAge < v.age) v.retireAge = v.age;
    var r = estimate(v);

    $("pc-potOut").textContent = gbp(v.pot);
    $("pc-contribOut").textContent = gbp(v.monthly) + " a month";
    $("pc-ageOut").textContent = v.age;
    $("pc-retOut").textContent = v.retireAge;
    $("pc-lumpOut").textContent = v.lumpPct ? v.lumpPct + "%" : "None";

    $("pc-total").textContent = gbp(r.total * 52);
    var startAge = Math.max(v.retireAge, v.age);
    $("pc-subLine").textContent = gbp(r.total, 2) + " a week \u00B7 " + gbp(r.potWeekly * 52) + " a year from your pots + " + gbp(r.spWeekly * 52) + " State Pension";

    var early = startAge < r.spa;
    var max = Math.max(r.total, 1);
    $("pc-p1Age").textContent = startAge;
    $("pc-p1End").textContent = early ? (r.spa - 1) : startAge;
    $("pc-p1Amt").textContent = gbp(r.potWeekly * 52);
    $("pc-b1Pot").style.width = (r.potWeekly / max * 100) + "%";
    $("pc-phase1").hidden = !early;

    $("pc-p2Age").textContent = Math.max(r.spa, startAge) + "+";
    $("pc-p2Amt").textContent = gbp(r.total * 52);
    $("pc-b2Pot").style.width = (r.potWeekly / max * 100) + "%";
    $("pc-b2Sp").style.width = (r.spWeekly / max * 100) + "%";

    $("pc-fPot").textContent = gbp(r.potAtRet);
    $("pc-fLump").textContent = gbp(r.lump);
    $("pc-fSpa").textContent = r.spa;
    $("pc-aRate").textContent = (r.rate * 100).toFixed(2) + "%";
    $("pc-aAge").textContent = v.retireAge;

    $("pc-gapNote").textContent = early
      ? "Between " + startAge + " and " + r.spa + " you\u2019d rely on your pots alone: " + gbp(r.potWeekly * 52) + " a year. Your State Pension starts at " + r.spa + "."
      : "Your State Pension is already being paid from " + r.spa + ", so it adds to your pot income straight away.";
  }

  inputs.forEach(function (el) { el.addEventListener("input", render); });
  render();
})();

/* ===== Home: scale the Figma desktop sections and move the calculator into its slot ===== */
(function () {
  var slot = document.querySelector('.cv-calc-slot'), calc = document.getElementById('calculator');
  if (!document.querySelector('.cv')) return;
  var home = calc && calc.parentNode, mq = window.matchMedia('(min-width: 1200px)');
  function fit() {
    var w = document.documentElement.clientWidth, root = document.documentElement.style;
    // The widest content in the 2560 Figma design (the hero heading to the hero intro text) reaches 978px either side of the
    // centre line, so the content needs 1956 design px. Below 2560 the design is scaled so all of it fits with a side margin
    // (5% of the window, at least 60px); above 2560 the whole frame scales to the window edge to edge, like Figma.
    var CONTENT = 1956, margin = Math.max(60, w * 0.05);
    var s = w > 2560 ? w / 2560 : Math.min(1, (w - 2 * margin) / CONTENT);
    root.setProperty('--s', s);
    // extra width (in design pixels) on each side of the 2560 design once it is scaled into this window
    root.setProperty('--bleed', Math.max(0, Math.ceil((w / s - 2560) / 2)));
  }
  function place() { if (!slot || !calc) return; if (mq.matches) { if (calc.parentNode !== slot) slot.appendChild(calc); } else if (calc.parentNode !== home) home.appendChild(calc); }
  fit(); place();
  window.addEventListener('resize', fit);
  if (mq.addEventListener) mq.addEventListener('change', place); else mq.addListener(place);
})();


/* ===== Home: How I Can Help tabs (click to switch; rotate on their own with a progress line) ===== */
(function () {
  var tabs = [].slice.call(document.querySelectorAll('.cv--page .cv-tab'));
  var panels = [].slice.call(document.querySelectorAll('.cv--page .cv-tabpanel'));
  if (!tabs.length || tabs.length !== panels.length) return;
  var DUR = 7000, cur = 0, t0 = performance.now();
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bars = tabs.map(function (t) { return t.querySelector('.cv-prog'); });
  var labels = tabs.map(function (t) { return t.querySelector('.cv-txt'); });
  var full = tabs[0].offsetWidth;
  // statistics count up from zero each time their panel is shown (the £, K, + and % stay put)
  function countUp(panel) {
    if (still) return;
    panel.querySelectorAll('.cv-count').forEach(function (el) {
      var full = el.getAttribute('data-full'); if (full === null) { full = el.textContent; el.setAttribute('data-full', full); }
      var m = full.match(/^(\D*)(\d[\d,]*)(.*)$/s); if (!m) return;
      var end = parseInt(m[2].replace(/,/g, ''), 10), start = performance.now(), D = 1200;
      (function step(now) {
        var k = Math.min(1, (now - start) / D), e = 1 - Math.pow(1 - k, 3);
        el.textContent = m[1] + Math.round(end * e).toLocaleString('en-GB') + m[3];
        if (k < 1) requestAnimationFrame(step);
      })(start);
    });
  }
  var seen = false;
  function show(i) {
    var changed = i !== cur || !seen; cur = i; t0 = performance.now();
    panels.forEach(function (p, j) { p.style.display = j === i ? '' : 'none'; });
    if (changed && seen) countUp(panels[i]);
    labels.forEach(function (l, j) { if (l) l.style.color = j === i ? 'rgba(10,23,33,1)' : 'rgba(10,23,33,.5)'; });
    bars.forEach(function (b, j) { if (b) b.style.width = (j === i && still ? full : 0) + 'px'; });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(i); });
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); } });
  });
  function tick(now) {
    if (!still) {
      var p = Math.min(1, (now - t0) / DUR);
      if (bars[cur]) bars[cur].style.width = (p * full) + 'px';
      if (p >= 1) show((cur + 1) % tabs.length);
    }
    requestAnimationFrame(tick);
  }
  show(0); requestAnimationFrame(tick);
  if ('IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !seen) { seen = true; countUp(panels[cur]); sio.disconnect(); } }); }, { threshold: 0.4 });
    sio.observe(panels[0].parentNode);
  } else { seen = true; }
})();

/* ===== Home: "Where would you like to start?" image follows the card that is stacked on top ===== */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.hstack .scard--q'));
  var imgs = [].slice.call(document.querySelectorAll('.hstack__media img'));
  if (!cards.length || cards.length !== imgs.length) return;
  imgs.forEach(function (im) { im.loading = 'eager'; });
  var cur = 0, ticking = false;
  function update() {
    ticking = false;
    if (document.querySelector('.hstack.is-pinned')) return;   /* desktop: the pinned script below handles the image */
    var line = 200, idx = 0;
    cards.forEach(function (c, i) { if (c.getBoundingClientRect().top <= line) idx = i; });
    if (idx !== cur) { imgs[cur].classList.remove('is-on'); imgs[idx].classList.add('is-on'); cur = idx; }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update); update();
})();

/* ===== Home: journey steps fade up one by one as they reach the screen ===== */
(function () {
  var steps = [].slice.call(document.querySelectorAll('.cv-step'));
  if (!steps.length) return;
  if (!('IntersectionObserver' in window)) { steps.forEach(function (s) { s.classList.add('is-in'); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -15% 0px', threshold: 0.2 });
  steps.forEach(function (s) { io.observe(s); });
})();

/* Testimonials: video stage (coming-soon state, slider, pop-up player) */
document.querySelectorAll('[data-tt]').forEach((root) => {
  const rail = root.querySelector('.tt-rail');
  const vids = [...rail.querySelectorAll('.tt-vid')];
  const count = root.querySelector('.tt-nav output');
  root.classList.toggle('has-video', vids.length > 0);
  root.classList.toggle('has-many', vids.length > 1);

  const index = () => Math.round(rail.scrollLeft / Math.max(rail.clientWidth, 1));
  const update = () => { if (count) count.textContent = `${index() + 1} / ${vids.length}`; };
  root.querySelectorAll('.tt-nav button').forEach((btn) => btn.addEventListener('click', () => {
    const step = btn.dataset.dir === 'next' ? 1 : -1;
    const n = (index() + step + vids.length) % vids.length;
    rail.scrollTo({ left: n * rail.clientWidth, behavior: 'smooth' });
  }));
  rail.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  update();

  const dialog = root.querySelector('.tt-modal');
  const player = dialog.querySelector('video');
  rail.addEventListener('click', (e) => {
    const card = e.target.closest('.tt-vid');
    if (!card) return;
    player.querySelectorAll('track').forEach((t) => t.remove());
    player.src = card.dataset.video;
    if (card.dataset.captions) {
      const track = Object.assign(document.createElement('track'), { kind: 'captions', srclang: 'en', label: 'English', src: card.dataset.captions, default: true });
      player.append(track);
    }
    dialog.showModal();
    player.play().catch(() => {});
  });
  dialog.querySelector('.tt-modal__x').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { player.pause(); player.removeAttribute('src'); player.load(); });
});

/* ===== Home: "Where would you like to start?" pinned stacking (desktop) =====
   The section is pinned while you scroll; each card slides up and lands a little lower than the one
   before (so every tab stays visible). The image switches as each card lands. When the last card has
   landed there is a short pause, then the section releases. Phones keep the simple stacked list. */
(function () {
  var sec = document.querySelector('.hstack'); if (!sec) return;
  var inner = sec.querySelector('.hstack__in'), box = sec.querySelector('.hstack__cards');
  var cards = [].slice.call(sec.querySelectorAll('.scard--q'));
  var imgs = [].slice.call(sec.querySelectorAll('.hstack__media img'));
  var nav = document.querySelector('header.nav');
  var mq = window.matchMedia('(min-width: 1081px)');
  var STAGGER = 22, GAP = 48, START = 40, DWELL = 220, flow = [], total = 0, cur = -1, on = false, ticking = false;
  function zoom() { return parseFloat(getComputedStyle(sec).zoom) || 1; }
  function layout() {
    if (!mq.matches) {
      if (on) { sec.classList.remove('is-pinned'); sec.style.height = ''; cards.forEach(function (c) { c.style.transform = ''; }); on = false; }
      return;
    }
    sec.classList.add('is-pinned'); on = true;
    var z = zoom(), hdr = nav ? nav.offsetHeight : 64;
    var pinH = (window.innerHeight - hdr) / z;
    sec.style.setProperty('--pin-top', (hdr / z) + 'px');
    sec.style.setProperty('--pin-h', pinH + 'px');
    /* size the photo to the space left under the heading, so it never runs past the bottom of the pinned area */
    var media = sec.querySelector('.hstack__media');
    if (media) {
      media.style.height = ''; media.style.minHeight = '';
      var mTop = (media.getBoundingClientRect().top - inner.getBoundingClientRect().top) / z;
      var room = Math.min(693, pinH - mTop - 48);
      media.style.minHeight = '0px';
      media.style.height = Math.max(160, room) + 'px';
    }
    var y = START; flow = cards.map(function (c) { var t = y; y += c.offsetHeight + GAP; return t; });
    var last = cards.length - 1;
    total = Math.max(0, flow[last] - last * STAGGER) + DWELL;     /* scroll distance (section px) until release */
    sec.style.height = (pinH + total) + 'px';
    update();
  }
  function update() {
    ticking = false; if (!on) return;
    var z = zoom(), d = Math.max(0, -sec.getBoundingClientRect().top / z);
    var landed = 0;
    cards.forEach(function (c, i) {
      var slot = i * STAGGER, yy = Math.max(slot, flow[i] - d);
      if (yy <= slot + 160) landed = i;   /* switch the image once a card is most of the way up */
      c.style.transform = 'translate3d(0,' + yy.toFixed(1) + 'px,0)';
    });
    if (imgs.length === cards.length && landed !== cur) { imgs.forEach(function (im, i) { im.classList.toggle('is-on', i === landed); }); cur = landed; }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', layout);
  if (mq.addEventListener) mq.addEventListener('change', layout);
  window.addEventListener('load', layout); layout();
})();
