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

    $("pc-total").textContent = gbp(r.total, 2);
    var startAge = Math.max(v.retireAge, v.age);
    $("pc-subLine").textContent = gbp(r.total * 52) + " a year \u00B7 " + gbp(r.potWeekly, 2) + " from your pots + " + gbp(r.spWeekly, 2) + " State Pension";

    var early = startAge < r.spa;
    var max = Math.max(r.total, 1);
    $("pc-p1Age").textContent = startAge;
    $("pc-p1End").textContent = early ? (r.spa - 1) : startAge;
    $("pc-p1Amt").textContent = gbp(r.potWeekly, 2);
    $("pc-b1Pot").style.width = (r.potWeekly / max * 100) + "%";
    $("pc-phase1").hidden = !early;

    $("pc-p2Age").textContent = Math.max(r.spa, startAge) + "+";
    $("pc-p2Amt").textContent = gbp(r.total, 2);
    $("pc-b2Pot").style.width = (r.potWeekly / max * 100) + "%";
    $("pc-b2Sp").style.width = (r.spWeekly / max * 100) + "%";

    $("pc-fPot").textContent = gbp(r.potAtRet);
    $("pc-fLump").textContent = gbp(r.lump);
    $("pc-fSpa").textContent = r.spa;
    $("pc-aRate").textContent = (r.rate * 100).toFixed(2) + "%";
    $("pc-aAge").textContent = v.retireAge;

    $("pc-gapNote").textContent = early
      ? "Between " + startAge + " and " + r.spa + " you\u2019d rely on your pots alone: " + gbp(r.potWeekly, 2) + " a week. Your State Pension starts at " + r.spa + "."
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
  function fit() { document.documentElement.style.setProperty('--s', Math.min(1, (window.innerWidth - 40) / 1720)); }
  function place() { if (!slot || !calc) return; if (mq.matches) { if (calc.parentNode !== slot) slot.appendChild(calc); } else if (calc.parentNode !== home) home.appendChild(calc); }
  fit(); place();
  window.addEventListener('resize', fit);
  if (mq.addEventListener) mq.addEventListener('change', place); else mq.addListener(place);
})();

/* ===== Home: stacking service cards (left column pins, cards stack and compact on scroll) ===== */
(function () {
  var page = document.querySelector('.cv--page');
  if (!page) return;
  var cards = [].slice.call(page.querySelectorAll('.cv-scard'));
  var sticks = [].slice.call(page.querySelectorAll('.cv-stick'));
  if (!cards.length) return;
  var mq = window.matchMedia('(min-width: 1200px)');
  var NAV = 64, GAP = 40, STEP = 44;           // pin line below the nav; each stacked card leaves its tab showing
  var inner = page.querySelector('.cv__in');
  function dy(el) { var y = 0; while (el && el !== inner) { y += el.offsetTop; el = el.offsetParent; } return y; }   // design y inside the canvas
  var tops = cards.map(dy);
  var hs = cards.map(function (c) { return c.offsetHeight; });
  var last = cards.length - 1;
  var stickTop = Math.min.apply(null, sticks.map(dy));
  var stickBottom = Math.max.apply(null, sticks.map(function (e) { return dy(e) + e.offsetHeight; }));
  var stackEnd = tops[last] + hs[last];
  function frame() {
    if (!mq.matches) { cards.concat(sticks).forEach(function (e) { e.style.transform = ''; }); return; }
    var s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1;
    var top = page.getBoundingClientRect().top;          // viewport y of design y = 0
    var moves = cards.map(function (c, i) {
      var natural = top + tops[i] * s, pin = NAV + GAP + i * STEP * s;
      var cap = (tops[last] - tops[i]) - (last - i) * STEP;
      return Math.max(0, Math.min(cap, (pin - natural) / s));
    });
    cards.forEach(function (c, i) {
      var depth = 0;
      for (var j = i + 1; j < cards.length; j++) {
        var gapToCard = (tops[j] + moves[j]) - (tops[i] + moves[i]);
        depth += Math.max(0, Math.min(1, 1 - (gapToCard - STEP * (j - i)) / hs[i]));
      }
      var sc = 1 - 0.04 * depth;
      c.style.transformOrigin = '50% 0';
      c.style.transform = 'translateY(' + moves[i] + 'px) scale(' + sc + ')';
      c.style.zIndex = 10 + i;
    });
    var pinL = NAV + GAP, naturalL = top + stickTop * s;
    var moveL = Math.max(0, Math.min(stackEnd - stickBottom, (pinL - naturalL) / s));
    sticks.forEach(function (e) { e.style.transform = 'translateY(' + moveL + 'px)'; });
  }
  var ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; frame(); }); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();
})();
