"""Find the dashed connector lines in a journey image and write a gold, pulsing SVG overlay that sits exactly on them."""
import sys, json, numpy as np, cv2
from PIL import Image
def overlay(path, W=960, H=540, period=2.6, link=24, lo=232):
    a=np.asarray(Image.open(path).convert('L').resize((W,H))).astype(np.uint8)
    m=((a<lo)&(a>150)).astype(np.uint8)
    n,lab,st,cen=cv2.connectedComponentsWithStats(m,8)
    D=[]
    for i in range(1,n):
        x,y,w,h,area=st[i]
        if 18<=area<=40 and 7<=max(w,h)<=12 and min(w,h)>=3:
            ys,xs=np.where(lab==i); pts=np.stack([xs,ys],1).astype(np.float32)
            vx,vy,cx,cy=cv2.fitLine(pts,cv2.DIST_L2,0,0.01,0.01).flatten()
            L=max(w,h)/2*0.95; D.append([cx,cy,vx,vy,L])
    D=np.array(D)
    if not len(D): return ''
    # link neighbouring dashes into chains
    c=D[:,:2]; dist=np.linalg.norm(c[:,None]-c[None],axis=2); np.fill_diagonal(dist,1e9)
    adj=[list(np.where(dist[i]<link)[0]) for i in range(len(D))]
    seen=set(); chains=[]
    starts=sorted(range(len(D)),key=lambda i:(len(adj[i])!=1,-c[i][1]))
    for s in starts:
        if s in seen: continue
        ch=[s]; seen.add(s); cur=s
        while True:
            nx=[j for j in sorted(adj[cur],key=lambda j:dist[cur][j]) if j not in seen]
            if not nx: break
            cur=nx[0]; ch.append(cur); seen.add(cur)
        if len(ch)>=3: chains.append(ch)
    out=[f'<svg class="jr-flow" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">']
    for ch in chains:
        for k,i in enumerate(ch):
            cx,cy,vx,vy,L=D[i]
            d=round(k/len(ch)*period*0.6,2)
            out.append(f'<line x1="{cx-vx*L:.1f}" y1="{cy-vy*L:.1f}" x2="{cx+vx*L:.1f}" y2="{cy+vy*L:.1f}" style="--d:{d}s"/>')
    out.append('</svg>')
    return ''.join(out), [len(ch) for ch in chains], len(D)
if __name__=='__main__':
    svg,chains,nd=overlay(sys.argv[1],link=float(sys.argv[3]) if len(sys.argv)>3 else 24,lo=int(sys.argv[4]) if len(sys.argv)>4 else 232); print(nd,chains); open(sys.argv[2],'w').write(svg)
