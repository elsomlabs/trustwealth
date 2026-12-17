import json,sys
P=json.load(open('compact2.json'))[sys.argv[1]]
print(P['name'],P['h'],[ (s['n'],s.get('y')) for s in P['sec'] if s['t']=='C'])
for i,st in enumerate(P['st']): print('st',i,st)
post=[s for s in P['sec'] if s.get('n','').startswith('post')][0]
print('post',post['x'],post['y'],post['w'],post['h'])
for c in post['ch']:
    if c['t']=='T':
        r=c['r']; rs='' if isinstance(r,int) else ' R'+json.dumps(r)
        print(f"T {c['x']} {c['y']} {c.get('h','-')} r{r if isinstance(r,int) else ''}{rs} | {c['s']}")
    elif c['t']=='F' and c.get('n')=='span': print('dot',c['x'],c['y'])
    else: print('F',json.dumps(c,ensure_ascii=False))
