import json, glob, hashlib
def hexc(c):
    a = c[3]
    s = '%02x%02x%02x' % tuple(int(round(v)) for v in c[:3])
    return s if a >= 1 else s + '%02x' % int(round(a * 255))
def num(v):
    v = round(v, 1); return int(v) if v == int(v) else v
def comp(n, styles, sidx, pw=None, ph=None):
    o = {'t': n['t']}
    for k in ('x', 'y', 'w', 'h'): o[k] = num(n[k])
    if n['t'] == 'T':
        o['s'] = n['s']; o['al'] = n['al']; o['a'] = n['auto']
        rr = []
        for a, b, st in n['runs']:
            st = st[:5] + [hexc(st[5])] + st[6:]
            key = json.dumps(st)
            if key not in sidx: sidx[key] = len(styles); styles.append(st)
            rr.append([a, b, sidx[key]])
        o['r'] = rr if len(rr) > 1 or rr[0][0] != 0 or rr[0][1] != len(n['s']) else rr[0][2]
        return o
    if n['t'] == 'I':
        o['img'] = n.get('img'); 
        if n.get('fit') == 'FIT': o['fit'] = 1
        if n.get('r'): o['rad'] = n['r']
        if n.get('op'): o['op'] = n['op']
        return o
    if n['t'] == 'S': o['svg'] = n['svg'].replace(' aria-hidden="true"', ''); return o
    o['n'] = n['n']
    if n.get('f'):
        f = []
        for p in n['f']:
            if 'c' in p: f.append(hexc(p['c']))
            elif 'g' in p: f.append({'g': p['g']['k'], 'a': p['g']['a'], 'st': [[hexc(s[0]), round(s[1], 3)] for s in p['g']['st']]})
            elif 'img' in p: f.append({'img': p['img']})
        o['f'] = f
    if n.get('s'): o['s'] = [hexc(n['s'][0]), n['s'][1]]
    if n.get('r'): o['rad'] = n['r']
    if n.get('fx'): o['fx'] = [[e[0], e[1], e[2], e[3], e[4], hexc(e[5])] for e in n['fx']]
    for k in ('bb', 'op', 'clip', 'rot'):
        if n.get(k): o[k] = n[k]
    ch = []
    for c in n.get('ch', []):
        # drop children entirely outside a clipping frame
        if n.get('clip') and (c['y'] >= n['h'] or c['y'] + c['h'] <= 0 or c['x'] >= n['w'] or c['x'] + c['w'] <= 0): continue
        ch.append(comp(c, styles, sidx))
    if ch: o['ch'] = ch
    return o
out = {}
shared = {}
for f in sorted(glob.glob('json/*.json')):
    d = json.load(open(f)); k = f.split('/')[-1][:2]
    styles, sidx = [], {}
    secs = []
    for s in d['sections']:
        c = comp(s, styles, sidx)
        secs.append(c)
    out[k] = {'name': d['name'], 'h': d['h'], 'bg': hexc(d['bg']), 'st': styles, 'sec': secs}
# detect shared sections (same content ignoring y) - compare with styles resolved
def resolved(sec, st):
    j = json.loads(json.dumps(sec)); j['y'] = 0
    def fix(n):
        if n['t'] == 'T': n['r'] = [[a, b, st[i]] for a, b, i in n['r']] if isinstance(n['r'], list) else st[n['r']]
        for c in n.get('ch', []): fix(c)
    fix(j); return json.dumps(j, sort_keys=True)
sig = {}
for k, p in out.items():
    for s in p['sec']:
        if s.get('n') in ('foot', 'closer'):
            sig.setdefault(s['n'], {}).setdefault(hashlib.md5(resolved(s, p['st']).encode()).hexdigest(), []).append(k)
for n, v in sig.items(): print(n, {h[:6]: ks for h, ks in v.items()})
json.dump(out, open('compact.json', 'w'), separators=(',', ':'), ensure_ascii=False)
for k, p in out.items(): print(k, len(json.dumps(p, separators=(',', ':'), ensure_ascii=False)))
