(() => {
const R = v => Math.round(v * 10) / 10;
const ROOT = document.documentElement;
const sx = window.scrollX, sy = window.scrollY;
const W = {100:'Thin',200:'ExtraLight',300:'Light',400:'Regular',500:'Medium',600:'SemiBold',700:'Bold',800:'ExtraBold',900:'Black'};
const fam = s => /Big Shoulders/i.test(s) ? 'Big Shoulders Display' : 'Geist';
const parseColor = c => { const m = c && c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); const a = p.length > 3 ? p[3] : 1; if (a === 0) return null; return [p[0], p[1], p[2], R(a*100)/100]; };
const box = el => { const r = el.getBoundingClientRect(); return { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height }; };
function splitTop(s) { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; }
function gradient(bi) {
  const m = bi.match(/^(repeating-)?(linear|radial)-gradient\((.*)\)$/s); if (!m || m[1]) return null;
  const parts = splitTop(m[3]); let angle = 180; let kind = m[2];
  if (kind === 'linear') { const a = parts[0]; if (/deg$/.test(a)) { angle = parseFloat(a); parts.shift(); } else if (/^to /.test(a)) { const map = {'to top':0,'to right':90,'to bottom':180,'to left':270,'to top right':45,'to bottom right':135,'to bottom left':225,'to top left':315}; angle = map[a] ?? 180; parts.shift(); } }
  else if (!/^(rgb|#|transparent)/.test(parts[0])) parts.shift();
  const stops = parts.map((p, i) => { const cm = p.match(/(rgba?\([^)]*\)|transparent)\s*([\d.]+%)?/); if (!cm) return null; const c = cm[1] === 'transparent' ? [0,0,0,0] : (() => { const q = cm[1].match(/\(([^)]+)\)/)[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [q[0], q[1], q[2], q.length > 3 ? q[3] : 1]; })(); return [c, cm[2] ? parseFloat(cm[2]) / 100 : null]; }).filter(Boolean);
  stops.forEach((s, i) => { if (s[1] === null) s[1] = stops.length === 1 ? 0 : i / (stops.length - 1); });
  return { k: kind === 'linear' ? 'L' : 'R', a: angle, st: stops };
}
const imgName = u => { const m = u.match(/assets\/(?:img|video)\/([^"')?#]+)/); return m ? m[1] : null; };
function visuals(el, cs) {
  const v = {};
  const fills = [];
  const bg = parseColor(cs.backgroundColor); if (bg) fills.push({ c: bg });
  if (cs.backgroundImage && cs.backgroundImage !== 'none') {
    for (const layer of splitTop(cs.backgroundImage).reverse()) {
      if (/gradient\(/.test(layer)) { const g = gradient(layer); if (g) fills.push({ g }); }
      else { const n = imgName(layer); if (n) fills.push({ img: n, fit: cs.backgroundSize === 'contain' ? 'FIT' : 'FILL' }); }
    }
  }
  if (fills.length) v.f = fills;
  const bw = ['Top','Right','Bottom','Left'].map(s => cs['border' + s + 'Style'] !== 'none' ? parseFloat(cs['border' + s + 'Width']) : 0);
  if (bw.some(x => x > 0)) { const sides = ['Top','Right','Bottom','Left']; const i = bw.findIndex(x => x > 0); const sc = parseColor(cs['border' + sides[i] + 'Color']); if (sc) v.s = [sc, bw]; }
  const rad = ['TopLeft','TopRight','BottomRight','BottomLeft'].map(k => Math.min(parseFloat(cs['border' + k + 'Radius']) || 0, 9999));
  if (rad.some(x => x)) v.r = rad;
  if (cs.boxShadow && cs.boxShadow !== 'none') {
    v.fx = splitTop(cs.boxShadow).map(s => { const inset = /inset/.test(s); const c = parseColor((s.match(/rgba?\([^)]*\)/) || [''])[0]); const nums = s.replace(/rgba?\([^)]*\)/, '').replace('inset', '').trim().split(/\s+/).map(parseFloat); if (!c) return null; return [inset ? 1 : 0, nums[0] || 0, nums[1] || 0, nums[2] || 0, nums[3] || 0, c]; }).filter(Boolean);
    if (!v.fx.length) delete v.fx;
  }
  if (cs.backdropFilter && cs.backdropFilter !== 'none') { const m = cs.backdropFilter.match(/blur\(([\d.]+)px\)/); if (m) v.bb = parseFloat(m[1]); }
  const op = parseFloat(cs.opacity); if (op < 1) v.op = op;
  if ((cs.overflow === 'hidden' || cs.overflow === 'clip' || cs.overflowX === 'hidden') && el !== document.body) v.clip = 1;
  return v;
}
const hasVisual = v => v.f || v.s || v.fx || v.clip;
const hidden = (el, cs) => cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0;
const INLINE = new Set(['inline', 'contents']);
function textBlock(el) { for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim()) return true;
  const d = getComputedStyle(el).display; if (/flex|grid/.test(d) || !el.textContent.trim() || !el.children.length) return false;
  for (const c of el.children) { if (c.tagName === 'BR') continue; const cd = getComputedStyle(c); if (hidden(c, cd)) continue; if (!/^inline/.test(cd.display) || c.tagName === 'IMG' || c.tagName === 'svg') return false; if (c.children.length && !textBlockInline(c)) return false; }
  return true; }
function textBlockInline(el) { for (const c of el.children) { const cd = getComputedStyle(c); if (hidden(c, cd)) continue; if (!/^inline/.test(cd.display) || c.tagName === 'IMG' || c.tagName === 'svg') return false; } return true; }
const NOTEXT = new Set();
function transform(s, t) { if (t === 'uppercase') return s.toUpperCase(); if (t === 'lowercase') return s.toLowerCase(); if (t === 'capitalize') return s.replace(/(^|\s|[-("“])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()); return s; }
function runStyle(cs) {
  const c = parseColor(cs.color) || [0,0,0,1];
  const lh = cs.lineHeight === 'normal' ? 0 : parseFloat(cs.lineHeight);
  const ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing);
  const wt = Math.min(900, Math.max(100, Math.round(parseInt(cs.fontWeight) / 100) * 100));
  return [fam(cs.fontFamily), W[wt], R(parseFloat(cs.fontSize)), R(lh), R(ls), c, /underline/.test(cs.textDecorationLine) ? 1 : 0, cs.fontStyle === 'italic' ? 1 : 0];
}
function collectText(el, extras) {
  const runs = []; let s = ''; let lastTop = null;
  const walk = (node, pcs) => {
    for (const n of node.childNodes) {
      if (n.nodeType === 3) { let t = n.data.replace(/[\t\n\r ]+/g, ' '); if (!t) continue; t = transform(t, pcs.textTransform); if (s.endsWith(' ') || s.endsWith('\n') || s === '') t = t.replace(/^ /, ''); if (!t) continue; runs.push([s.length, s.length + t.length, runStyle(pcs)]); s += t; }
      else if (n.nodeType === 1) {
        const cs = getComputedStyle(n); if (hidden(n, cs)) continue;
        if (n.tagName === 'BR') { s = s.replace(/ $/, '') + '\n'; continue; }
        if (n.tagName === 'svg' || n.tagName === 'IMG' || cs.display === 'inline-block' || cs.display === 'inline-flex' || cs.display === 'block' || cs.display === 'flex' || cs.display === 'grid') { if (n.tagName !== 'svg' && n.tagName !== 'IMG' && n.textContent.trim() && (cs.display === 'inline-block' || cs.display === 'inline-flex')) { if (hasVisual(visuals(n, cs))) { NOTEXT.add(n); extras.push(n); } const tp = Math.round(n.getBoundingClientRect().top); if (lastTop !== null && Math.abs(tp - lastTop) > 4 && / $/.test(s)) { s = s.slice(0, -1) + '\n'; } lastTop = tp; walk(n, cs); continue; } extras.push(n); continue; }
        walk(n, cs);
      }
    }
  };
  walk(el, getComputedStyle(el));
  const lead = s.length - s.replace(/^\s+/, '').length; const t = s.trim();
  const rr0 = runs.map(r => [Math.max(0, r[0] - lead), Math.min(t.length, r[1] - lead), r[2]]).filter(r => r[1] > r[0]);
  const rr = []; for (const r of rr0) { const l = rr[rr.length - 1]; if (l && l[1] >= r[0] && JSON.stringify(l[2]) === JSON.stringify(r[2])) l[1] = Math.max(l[1], r[1]); else rr.push(r); }
  return { s: t, runs: rr };
}
function lineInfo(el, extras) { const rects = []; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t; while ((t = tw.nextNode())) { if (!t.data.trim()) continue; if (extras.some(x => x !== el && x.contains(t) && !NOTEXT.has(x))) continue; let p = t.parentElement, hid = false; while (p && p !== el) { const c = getComputedStyle(p); if (hidden(p, c)) { hid = true; break; } p = p.parentElement; } if (hid) continue; const rg = document.createRange(); rg.selectNodeContents(t); for (const r of rg.getClientRects()) if (r.width > 0.5 && r.height > 0.5) rects.push(r); }
  if (!rects.length) return { lines: 0, x: 0, y: 0, w: 0, h: 0 };
  const L = Math.min(...rects.map(r => r.left)), T = Math.min(...rects.map(r => r.top)), Rr = Math.max(...rects.map(r => r.right)), Bb = Math.max(...rects.map(r => r.bottom));
  const b = { left: L, top: T, width: Rr - L, height: Bb - T }; const tops = new Set(rects.map(r => Math.round(r.top / 4))); return { lines: tops.size, x: b.left + sx, y: b.top + sy, w: b.width, h: b.height }; }
function svgNode(el, cs) {
  const clone = el.cloneNode(true); const col = cs.color;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const b = box(el); clone.setAttribute('width', R(b.w)); clone.setAttribute('height', R(b.h));
  let html = clone.outerHTML.replace(/currentColor/g, col);
  if (!/fill=|stroke=/.test(html)) html = html.replace('<svg', `<svg fill="${col}"`);
  return html;
}
let count = 0;
function walk(el, parent, origin) {
  const cs = getComputedStyle(el); if (hidden(el, cs)) return;
  const b = box(el); if ((b.w < 0.5 || b.h < 0.5) && cs.overflow !== 'visible') return;
  const rel = (bb) => ({ x: R(bb.x - origin.x), y: R(bb.y - origin.y), w: R(bb.w), h: R(bb.h) });
  if (el.tagName === 'svg') { parent.ch.push({ t: 'S', ...rel(b), n: 'icon', svg: svgNode(el, cs) }); return; }
  if (el.tagName === 'IMG' || el.tagName === 'VIDEO') {
    const src = el.tagName === 'IMG' ? (el.currentSrc || el.src) : (el.poster || '');
    const n = imgName(src); const v = visuals(el, cs);
    parent.ch.push({ t: 'I', ...rel(b), n: n || 'image', img: n, fit: cs.objectFit === 'contain' ? 'FIT' : 'FILL', ...(v.r ? { r: v.r } : {}), ...(v.op ? { op: v.op } : {}) }); count++; return;
  }
  const v = visuals(el, cs);
  const cls = (el.getAttribute('class') || '').split(/\s+/)[0];
  const nm = cls || el.tagName.toLowerCase();
  let host = parent, hostOrigin = origin;
  if (hasVisual(v) || el.dataset.figframe) {
    const fr = { t: 'F', n: nm, ...rel(b), ...v, ch: [] };
    const mt = cs.transform && cs.transform.match(/^matrix\(([^)]+)\)/);
    if (mt) { const [a, bb] = mt[1].split(',').map(Number); const ang = Math.atan2(bb, a) * 180 / Math.PI; if (Math.abs(ang) > 0.5) { const ow = el.offsetWidth, oh = el.offsetHeight; const cx = b.x + b.w / 2, cy = b.y + b.h / 2; Object.assign(fr, rel({ x: cx - ow / 2, y: cy - oh / 2, w: ow, h: oh })); fr.rot = R(ang); } }
    parent.ch.push(fr); host = fr; hostOrigin = { x: b.x, y: b.y }; count++;
  }
  if (NOTEXT.has(el)) { for (const c of el.children) if (!c.textContent.trim()) walk(c, host, hostOrigin); return; }
  if (textBlock(el)) {
    const extras = []; const tx = collectText(el, extras);
    if (tx.s) {
      const li = lineInfo(el, extras);
      const pl = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), pr = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth), pt = parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth);
      const align = { left: 'L', start: 'L', center: 'C', right: 'R', end: 'R', justify: 'J' }[cs.textAlign] || 'L';
      const single = li.lines <= 1 && !tx.s.includes('\n');
      const node = { t: 'T', n: tx.s.slice(0, 40), s: tx.s, runs: tx.runs, al: align };
      const relH = bb => ({ x: R(bb.x - hostOrigin.x), y: R(bb.y - hostOrigin.y), w: R(bb.w), h: R(bb.h) });
      if (single) Object.assign(node, relH({ x: li.x, y: li.y, w: li.w, h: li.h }), { auto: 'W' });
      else Object.assign(node, relH({ x: b.x + pl, y: li.y, w: b.w - pl - pr, h: li.h }), { auto: 'H' });
      host.ch.push(node); count++;
    }
    for (const x of extras) walk(x, host, hostOrigin);
    return;
  }
  for (const c of el.children) walk(c, host, hostOrigin);
}
// sections: header, main children, footer, plus other body-level blocks
const blocks = [];
const pushBlock = el => { const cs = getComputedStyle(el); if (hidden(el, cs)) return; const b = box(el); if (b.h < 1) return; blocks.push(el); };
for (const el of document.body.children) {
  if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
  if (el.tagName === 'MAIN') { for (const c of el.children) pushBlock(c); } else pushBlock(el);
}
const docH = Math.max(ROOT.scrollHeight, document.body.scrollHeight);
const bodyBg = parseColor(getComputedStyle(document.body).backgroundColor) || [250, 250, 250, 1];
const sections = blocks.map(el => {
  const cs = getComputedStyle(el); const b = box(el); const v = visuals(el, cs);
  const nm = (el.getAttribute('class') || el.tagName.toLowerCase()).split(/\s+/)[0];
  const sec = { t: 'F', n: nm, x: R(b.x), y: R(b.y), w: R(b.w), h: R(b.h), ...v, ch: [], fixed: cs.position === 'fixed' || cs.position === 'sticky' ? 1 : 0 };
  if (!sec.clip) sec.noclip = 1;
  const origin = { x: b.x, y: b.y };
  for (const c of el.children) walk(c, sec, origin);
  return sec;
});
return { w: ROOT.clientWidth, h: docH, bg: bodyBg, sections, count };
})()
