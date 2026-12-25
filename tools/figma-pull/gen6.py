import json, html, math, re, os
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)  # run from anywhere; reads data/ and overlays/, writes cv-page.html and cv-tail.html here
H=json.load(open('data/p5-hero.json')); RR=json.load(open('data/p8-rest.json')); PP=json.load(open('data/p5-panels.json'))
hero=H['hero']; svgs=dict(H['SVG']); svgs.update(json.load(open('data/p5-svg.json')))
FR={f['id']:f for f in RR['frames']}; SHOW=FR['68:35']; PANELS=PP['panels']
LINES={"30:18":["WHAT COULD YOUR PENSION PAY YOU EACH WEEK?"],"35:186":["FREE RETIREMENT & LIFESTYLE REPORT."],"58:566":["ONE-SIZE-FITS-ALL PRODUCTS FORCE YOU","TO IGNORE THE DETAILS, OR FILL THE GAPS","WITH GUESSWORK."]}
IMG={'ecd7470768':'help-prep.webp','8827944273':'help-living.webp','5717313f40':'help-protect.webp','607f60397c':'card-1.webp','0fb2e4dd44':'card-2.webp','cb04585839':'card-3.webp','607d3ff242':'card-4.webp','4ccb222884':'card-5.webp','552dd76acd':'journey-4.webp','622426691f':'journey-5.webp','9bb522ed08':'journey-6.webp','14965ea4fb':'journey-3.webp','174b0bfd67':'journey-2.webp','2d0529b87f':'journey-1.webp','c0cf527a0d':'home-coast.webp','b752b6f76d':'app-house.webp','a7299da25c':'oak-tree.webp','2a08f3e9b0':'mark-navy.png','44c1816d32':'mark-white.png','02ef860066':'svc-pensions.webp','8e6306f4b8':'svc-investments.webp','4c68c02718':'svc-protection.webp','bcbde7a9de':'svc-business.webp','11395f21e2':'svc-equity.webp','b7ee7d399a':'about-room.webp','2899874841':'logo-navy.png','3c3e784828':'home-house.webp','7b823ff257':'planner-preview.webp'}
WT={'Regular':400,'Medium':500,'SemiBold':600,'Semi Bold':600,'Bold':700,'ExtraBold':800,'Extra Bold':800}
PLANNER='https://leestunell.retirementandlifestyleplanner.co.uk/'
HREF={'Book A Call With Me':'./contact/index.html','Book a Call With Us':'./contact/index.html','About Me':'./about/index.html','Get Your Free Retirement Report':PLANNER,'Pensions':'./services/pensions/index.html','Investments':'./services/investments/index.html','Equity Release':'./services/equity-release/index.html','Protection Insurance':'./services/protection/index.html','Business Protection':'./services/business-protection/index.html'}
TAG={'30:12':'h1','30:16':'h2','35:186':'h2','58:566':'h2'}
px=lambda v: f"{round(v,2)}px"
def rgba(p): return f"rgba({p['c'][0]},{p['c'][1]},{p['c'][2]},{p['a']})"
def bg(fills):
    out=[]
    for p in reversed(fills or []):
        if 'c' in p: out.append(f"linear-gradient({rgba(p)},{rgba(p)})")
        elif 'g' in p and p['g']=='GRADIENT_LINEAR':
            a,b,_=p['t'][0]; ang=math.degrees(math.atan2(a,-b))%360
            stops=','.join(f"rgba({s[0]},{s[1]},{s[2]},{s[3]}) {round(s[4]*100,1)}%" for s in p['st'])
            out.append(f"linear-gradient({round(ang,1)}deg,{stops})")
    return f"background:{','.join(reversed(out))};" if out else ''
def deco(n):
    s=bg([f for f in n.get('f',[]) if 'img' not in f])
    if 'rad' in n: r=n['rad']; s+=f"border-radius:{' '.join(px(x) for x in r) if isinstance(r,list) else px(r)};"
    if 's' in n:
        sw=n['sw'] if isinstance(n['sw'],list) else [n['sw']]*4
        s+=f"border-style:solid;border-color:{rgba(n['s'][0])};border-width:{' '.join(px(x) for x in sw)};"
    sh=[]; 
    for e in n.get('fx',[]):
        if e['t'] in ('D','I'): sh.append(('inset ' if e['t']=='I' else '')+f"{px(e['x'])} {px(e['y'])} {px(e['b'])} {px(e['sp'] or 0)} rgba({e['c'][0]},{e['c'][1]},{e['c'][2]},{e['c'][3]})")
        elif e['t']=='L': s+=f"filter:blur({px(e['b']/2)});"
        elif e['t']=='B': s+=f"backdrop-filter:blur({px(e['b']/2)});"
    if sh: s+=f"box-shadow:{','.join(sh)};"
    if n.get('clip'): s+="overflow:hidden;"
    if n.get('op'): s+=f"opacity:{n['op']};"
    if n.get('rot'): s+=f"transform-origin:0 0;transform:rotate({-n['rot']}deg);"
    return s
def box(n): return f"left:{px(n['x'])};top:{px(n['y'])};width:{px(n['w'])};height:{px(n['h'])};"
def text(n):
    segs=n['seg']; g=segs[0]; fam,sty=g['font'].split('/')
    ffam='var(--display)' if fam.startswith('Big') else ("'Newsreader',Georgia,serif" if fam.startswith('Newsreader') else ("'Bricolage Grotesque',var(--body)" if fam.startswith('Bricolage') else 'var(--body)'))
    st=box(n)+f"font-family:{ffam};font-weight:{WT[sty.replace(' Italic','').replace('Italic','Regular')]};"+("font-style:italic;" if 'Italic' in sty else "")+f"font-size:{px(g['fs'])};line-height:{px(g['lh']) if g['lh']!='auto' else 'normal'};letter-spacing:{px(g['ls'])};text-align:{ {'L':'left','C':'center','R':'right','J':'justify'}[n['al']]};color:{rgba(g['fill'][0])};"
    if g['case']=='UPPER': st+="text-transform:uppercase;"
    c=n['c']
    def span(a,b):
        sub=html.escape(c[a:b]).replace('\n','<br>').replace('\u2028','<br>')
        for s in segs:
            if s['i'][0]<=a<s['i'][1]:
                css=''
                if s['fill'] and s['fill'][0]!=g['fill'][0]: css+=f"color:{rgba(s['fill'][0])};"
                if s['fs']!=g['fs']: css+=f"font-size:{px(s['fs'])};"
                if s['font']!=g['font']:
                    ss=s['font'].split('/')[1]; css+=f"font-weight:{WT[ss.replace(' Italic','').replace('Italic','Regular')]};"
                    if 'Italic' in ss: css+="font-style:italic;"
                return f'<span style="{css}">{sub}</span>' if css else sub
        return sub
    if n['id'] in LINES:
        st+="white-space:nowrap;"; parts=[]; pos=0
        for line in LINES[n['id']]:
            while pos<len(c) and c[pos] in ' \n': pos+=1
            a=pos; b=a+len(line); pos=b
            cuts=sorted(set([a,b]+[s['i'][0] for s in segs if a<s['i'][0]<b]))
            parts.append(''.join(span(x,y) for x,y in zip(cuts,cuts[1:])))
        inner='<br>'.join(parts)
    else:
        if n['ar']=='W': st+="white-space:nowrap;width:auto;"
        else:
            lhs=[x['lh'] for x in segs if x['lh']!='auto']
            if lhs and (c.count('\n')+1)*max(lhs) >= n['h']-1: st+="white-space:nowrap;"   # Figma shows no soft wraps here, so don't let wider browser text wrap
        if '\u2028' in c and fam.startswith('Big'): st+="white-space:nowrap;"
        cuts=sorted(set([0,len(c)]+[s['i'][0] for s in segs])); inner=''.join(span(x,y) for x,y in zip(cuts,cuts[1:]))
    tag=TAG.get(n['id'],'p')
    if n['id'] in COUNT: return f'<{tag} class="cv-el cv-txt cv-count" style="{st}">{inner}</{tag}>'
    if n['id']=='58:566': return f'<{tag} class="cv-el cv-txt cv-stick" style="{st}">{inner}</{tag}>'
    return f'<{tag} class="cv-el cv-txt" style="{st}">{inner}</{tag}>'
def first_text(n):
    if 'c' in n: return n['c']
    for k in n.get('k',[]):
        t=first_text(k)
        if t: return t
def render_kids(ks):
    out=[]; mask=None; group=[]
    def flush():
        if mask is None: out.extend(group); return
        g=next((f for f in mask.get('f',[]) if 'g' in f),None)
        if g:
            a,b,_=g['t'][0]; ang=math.degrees(math.atan2(a,-b))%360
            stops=','.join(f"rgba(0,0,0,{st[3]}) {round(st[4]*100,1)}%" for st in g['st'])
            mi=f"linear-gradient({round(ang,1)}deg,{stops})"
        else: mi='linear-gradient(#000,#000)'
        inner=''.join(group)
        out.append(f'<div class="cv-el cv-mask" style="{box(mask)}overflow:hidden;-webkit-mask-image:{mi};mask-image:{mi};"><div class="cv-el" style="left:{px(-mask["x"])};top:{px(-mask["y"])};width:0;height:0;">{inner}</div></div>')
    for k in ks:
        if k.get('mask'):
            flush(); mask=k; group=[]; continue
        group.append(node(k))
    flush(); return ''.join(out)
def node(n):
    if n.get('hid'): return ''
    nm=n['n']; t=n['t']
    if n['id']=='63:599':
        return f'<video class="cv-el cv-video" style="{box(n)}border-radius:{px(n["rad"])};object-fit:cover;" src="./assets/video/hero-couple.mp4" poster="./assets/img/hero-couple-poster.webp" autoplay muted loop playsinline preload="auto" aria-hidden="true"></video>'
    if nm=='pc-section': return f'<div class="cv-el cv-calc-slot" style="left:{px(n["x"])};top:{px(n["y"])};width:{px(n["w"])};"></div>'
    if t=='TEX': return text(n)
    if t=='VEC' or n.get('vec') or (t=='GRO' and n['id'] in svgs):
        sv=svgs.get(n['id'])
        if not sv: return ''
        m=re.search(r'width="([\d.]+)" height="([\d.]+)"',sv); sw,sh=float(m.group(1)),float(m.group(2))
        dx=(sw-n['w'])/2; dy=(sh-n['h'])/2
        if n['id'] in ('68:331','68:332'): dx=1600; dy=0
        sv=re.sub(r'<svg ',f'<svg class="cv-el" aria-hidden="true" style="left:{px(n["x"]-dx)};top:{px(n["y"]-dy)};width:{px(sw)};height:{px(sh)};" ',sv,1)
        return sv.replace('\n','')
    if nm.startswith('img: partners/'):
        return f'<img class="cv-el" style="{box(n)}object-fit:contain;" src="./assets/img/{nm[5:].split(" ")[0]}" alt="" >'
    img=next((f for f in n.get('f',[]) if 'img' in f),None)
    kids=render_kids(n.get('k',[]))
    if img and IMG.get(img['img']):
        fit='contain' if img['m']=='FIT' else 'cover'
        im=f'<img src="./assets/img/{IMG[img["img"]]}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:{fit};{("border-radius:"+(px(n["rad"]) if not isinstance(n["rad"],list) else " ".join(px(x) for x in n["rad"]))+";") if "rad" in n else ""}">'
        if nm=='image 2':
            return f'<a class="cv-el cv-planner" style="{box(n)}{deco(n)}" href="{PLANNER}" target="_blank" rel="noopener" aria-label="Open the free Retirement &amp; Lifestyle Planner (opens in a new tab)">{im}</a>'
        if n['id']=='63:597': return f'<div class="cv-el cv-bleedimg" style="{box(n)}{deco(n)}--x:{px(n["x"])};--w:{px(n["w"])};">{im}{kids}</div>'
        return f'<div class="cv-el" style="{box(n)}{deco(n)}">{im}{kids}</div>'
    if nm=='btn':
        label=first_text(n) or ''; href=HREF.get(label,'./contact/index.html'); tgt=' target="_blank" rel="noopener"' if href.startswith('http') else ''
        cls='cv-el cv-btn'+(' cv-stick' if n['id']=='58:561' else '')
        return f'<a class="{cls}" style="{box(n)}{deco(n)}" href="{href}"{tgt}>{kids}</a>'
    cls='cv-el'; extra=''; st=box(n)+deco(n)
    if n.get('n')=='step' and n['id'].startswith('105:'): cls+=' cv-step'
    if n['id'] in BLEED:
        bgc=next((f for f in n.get('f',[]) if 'c' in f),None)
        if bgc: cls+=' cv-bleed'; st+=f'--bg:{rgba(bgc)};'
    if n['id'] in TABS: cls+=' cv-tab'; extra=f' data-i="{TABS.index(n["id"])}" role="button" tabindex="0"'
    if nm=='progress': cls+=' cv-prog'
    if n['id'] in PANEL_IDS:
        i=PANEL_IDS.index(n['id']); cls+=' cv-tabpanel'; extra=f' data-i="{i}"'
        if i: st+='display:none;'
    if n['id']=='76:2':
        cyc=CYCLE; track=''.join(node(k) for k in n['k'])
        moved=''.join(node(dict(k,x=k['x']+cyc)) for k in n['k'])
        return f'<div class="cv-el cv-marquee" style="{st}"><div class="cv-el cv-marquee__track" style="left:0;top:0;width:{px(cyc)};height:{px(n["h"])};--cyc:{px(cyc)};">{track}{moved}</div></div>'
    return f'<div class="{cls}" style="{st}"{extra}>{kids}</div>'
BLEED={'24:2','24:3','68:35','68:27','105:2','140:2'}
TABS=['68:38','68:41','68:44','68:47','68:50']
PANEL_IDS=['68:54','68:99','68:160','68:203','68:248']
def find(n,i):
    if n['id']==i: return n
    for k in n.get('k',[]):
        x=find(k,i)
        if x: return x
# put the four hidden tab panels (read separately) into the show section
fr53=find(SHOW,'68:53'); byid={p['id']:p for p in PANELS}
# panels 2-5 now sit beside the Home frame in Figma so they can be edited; on the site they all take the Pensions panel's place
for p in PANELS: p['x']=12; p['y']=12
fr53['k']=[byid.get(k['id'],k) for k in fr53['k']]+[p for p in PANELS if p['id'] not in {k['id'] for k in fr53['k']}]
win=find(hero,'76:2'); xs=sorted(k['x'] for k in win['k']); step=(xs[-1]-xs[0])/(len(xs)-1); CYCLE=round(step*len(xs),1)
COUNT=set()
def mark(n):
    if n.get('n')=='stat':
        for k in n.get('k',[]):
            if k['t']=='TEX' and k['seg'][0]['font'].startswith('Big'): COUNT.add(k['id'])
    for k in n.get('k',[]): mark(k)
mark(SHOW); [mark(p) for p in PANELS]
HA=6484                                              # Figma y where the coded stack section (69:2) starts
order_home=[i for i in RR['homeOrder'] if i not in ('9:204','69:2','63:597')]   # nav is the site's own; stack is coded; coast follows the stack
def at0(f): return dict(f,x=0,k=[dict(c,x=c['x']+f['x']) for c in f.get('k',[])])
top=[hero if i=='24:2' else at0(FR[i]) for i in order_home]   # full-width sections: ignore the few px Figma offsets (they left a white sliver at the window edge)
canvas=[c for c in RR['canvas'] if c['y']<HA]
for c in canvas:
    if c['id']=='58:494': c['x']=1880          # mirrored in Figma: its x is the right edge, so place by its visual bounds
a_html=render_kids(top+canvas)
J=json.load(open('data/p7-journey.json')); svgs.update(J['SVG']); jn=dict(J['j']); jn['x']=0; jn['y']=0; HB=jn['h']
b_html=render_kids([jn])
# gold pulse over each image's dashed connector lines (built by dashes.py from the image itself)
import os
JR_OVERLAY={}
for k in range(1,7):
    f=f'overlays/jr{k}.svg'
    if os.path.exists(f): JR_OVERLAY[f'journey-{k}.webp']=open(f).read()
for img,svg in JR_OVERLAY.items():
    b_html=re.sub(r'(<img src="\./assets/img/'+re.escape(img)+r'"[^>]*>)', lambda m: m.group(1)+svg, b_html)
open('cv-page.html','w').write(f'<section class="cv cv--page d-only" style="--h:{HA}" aria-label="Home"><div class="cv__in">{a_html}</div></section>\n')
open('cv-tail.html','w').write(f'<section class="cv cv--tail d-only" style="--h:{round(HB,1)}" aria-label="What working with Trust Wealth looks like"><div class="cv__in">{b_html}</div></section>\n')
print(HA,HB,CYCLE,len(COUNT))
