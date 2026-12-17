const hx = s => ({ c: { r: parseInt(s.slice(0, 2), 16) / 255, g: parseInt(s.slice(2, 4), 16) / 255, b: parseInt(s.slice(4, 6), 16) / 255 }, a: s.length > 6 ? parseInt(s.slice(6, 8), 16) / 255 : 1 });
const solid = s => { const h = hx(s); return { type: 'SOLID', color: h.c, opacity: h.a }; };
function gT(a) { const r = (a - 90) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [[c, s, 0.5 - 0.5 * c - 0.5 * s], [-s, c, 0.5 + 0.5 * s - 0.5 * c]]; }
const GREY = { type: 'SOLID', color: { r: .85, g: .85, b: .86 } };
function paints(f) { return f.map(p => { if (typeof p === 'string') return solid(p); if (p.g) return { type: p.g === 'L' ? 'GRADIENT_LINEAR' : 'GRADIENT_RADIAL', gradientTransform: p.g === 'L' ? gT(p.a) : [[1, 0, 0], [0, 1, 0]], gradientStops: p.st.map(s => { const h = hx(s[0]); return { position: Math.min(1, Math.max(0, s[1])), color: { ...h.c, a: h.a } }; }) }; if (p.img) return GREY; return null; }).filter(Boolean); }
function deco(n, d) {
  n.fills = d.f ? paints(d.f) : [];
  if (d.s) { n.strokes = [solid(d.s[0])]; n.strokeAlign = 'INSIDE'; const w = d.s[1]; if (w.every(x => x === w[0])) n.strokeWeight = w[0]; else { n.strokeTopWeight = w[0]; n.strokeRightWeight = w[1]; n.strokeBottomWeight = w[2]; n.strokeLeftWeight = w[3]; } }
  if (d.rad) { const m = Math.min(d.w, d.h) / 2; n.topLeftRadius = Math.min(d.rad[0], m); n.topRightRadius = Math.min(d.rad[1], m); n.bottomRightRadius = Math.min(d.rad[2], m); n.bottomLeftRadius = Math.min(d.rad[3], m); }
  const fx = []; if (d.fx) for (const e of d.fx) { const h = hx(e[5]); fx.push({ type: e[0] ? 'INNER_SHADOW' : 'DROP_SHADOW', color: { ...h.c, a: h.a }, offset: { x: e[1], y: e[2] }, radius: e[3], spread: e[4], visible: true, blendMode: 'NORMAL', showShadowBehindNode: false }); }
  if (d.bb) fx.push({ type: 'BACKGROUND_BLUR', radius: d.bb, visible: true });
  if (fx.length) n.effects = fx;
  if (d.op) n.opacity = d.op;
}
let ST = [];
const UL = new Set();
function build(d, parent) {
  let n;
  if (d.t === 'F') {
    n = figma.createFrame(); n.name = d.n; parent.appendChild(n); n.x = d.x; n.y = d.y; n.resize(Math.max(d.w, 0.01), Math.max(d.h, 0.01)); deco(n, d); n.clipsContent = !!d.clip;
    if (d.f) { const im = d.f.find(p => p.img); if (im) n.name = d.n + ' [bg: ' + im.img + ']'; }
    if (d.rot) { const t = d.rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), cx = d.x + d.w / 2, cy = d.y + d.h / 2; n.relativeTransform = [[c, -s, cx - (c * d.w / 2 - s * d.h / 2)], [s, c, cy - (s * d.w / 2 + c * d.h / 2)]]; }
    for (const c of (d.ch || [])) build(c, n);
  } else if (d.t === 'I') {
    n = figma.createRectangle(); n.name = 'img: ' + (d.img || 'image') + (d.fit ? ' (fit)' : ''); parent.appendChild(n); n.x = d.x; n.y = d.y; n.resize(Math.max(d.w, 0.01), Math.max(d.h, 0.01)); deco(n, { w: d.w, h: d.h, rad: d.rad, op: d.op }); n.fills = [GREY];
  } else if (d.t === 'S') {
    n = figma.createNodeFromSvg(d.svg); n.name = 'icon'; parent.appendChild(n); n.x = d.x; n.y = d.y;
  } else if (d.t === 'T') {
    n = figma.createText(); parent.appendChild(n);
    const runs = Array.isArray(d.r) ? d.r : [[0, d.s.length, d.r]];
    const s0 = ST[runs[0][2]]; n.fontName = { family: s0[0], style: s0[1] }; n.characters = d.s; n.name = d.s.slice(0, 48);
    for (const [a, b, i] of runs) { const st = ST[i]; n.setRangeFontName(a, b, { family: st[0], style: st[1] }); n.setRangeFontSize(a, b, st[2]); n.setRangeLineHeight(a, b, st[3] ? { unit: 'PIXELS', value: st[3] } : { unit: 'AUTO' }); n.setRangeLetterSpacing(a, b, { unit: 'PIXELS', value: st[4] }); n.setRangeFills(a, b, [solid(st[5])]); if (st[6]) n.setRangeTextDecoration(a, b, 'UNDERLINE'); }
    n.textAlignHorizontal = { L: 'LEFT', C: 'CENTER', R: 'RIGHT', J: 'JUSTIFIED' }[d.al] || 'LEFT';
    if (d.a !== 'H') n.textAutoResize = 'WIDTH_AND_HEIGHT'; else { n.resize(Math.max(d.w + 1, 1), Math.max(d.h, 1)); n.textAutoResize = 'HEIGHT'; }
    n.x = d.x; n.y = d.y;
  } else if (d.t === 'C') {
    const home = figma.currentPage.findChild(x => x.name === 'Home — Desktop 2560');
    const src = home && home.findChild(x => x.name === d.n);
    if (!src) throw new Error('shared section ' + d.n + ' not found on Home');
    n = src.clone(); parent.appendChild(n); n.x = d.x; n.y = d.y;
  }
  return n;
}
async function buildPage(P, idx) {
  ST = P.st;
  for (const st of P.st) await figma.loadFontAsync({ family: st[0], style: st[1] });
  const old = figma.currentPage.findChild(n => n.name === P.name); if (old) old.remove();
  const pf = figma.createFrame(); pf.name = P.name; figma.currentPage.appendChild(pf); pf.resize(2560, P.h); pf.x = idx * 3160; pf.y = 0; pf.fills = [solid(P.bg)]; pf.clipsContent = true;
  // fixed nav goes on top: build it last
  const secs = P.sec.filter(s => s.n !== 'nav').concat(P.sec.filter(s => s.n === 'nav'));
  for (const s of secs) build(s, pf);
  let texts = 0, frames = 0, imgs = 0; pf.findAll(n => { if (n.type === 'TEXT') texts++; else if (n.type === 'FRAME') frames++; else if (n.name.startsWith('img:')) imgs++; return false; });
  return { id: pf.id, name: P.name, h: P.h, sections: pf.children.map(c => c.name), texts, frames, imgs };
}
