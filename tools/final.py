import json, sys
P=json.load(open('compact.json'))
def opt(n):
    if n['t']=='T':
        if n.get('al')=='L': del n['al']
        if n.get('a')=='W': del n['a']; n.pop('w',None); n.pop('h',None)
    if n['t']=='F' and n.get('w')==1 and n.get('h')==1: return None
    if 'ch' in n:
        n['ch']=[c for c in (opt(c) for c in n['ch']) if c]
        if not n['ch']: del n['ch']
    return n
for k,p in P.items():
    if k!='00': p['sec']=[({'t':'C','n':s['n'],'x':s['x'],'y':s['y']} if s.get('n') in ('foot','closer') else s) for s in p['sec']]
    navfrom={**{k2:'Services — Desktop 2560' for k2 in ('03','04','05','06','07')},**{k2:'Home — Desktop 2560' for k2 in ('14','15','16','17')},**{k2:'Blog — Desktop 2560' for k2 in ('10','11','12','13')}}
    def rep(s):
        if s.get('n')=='nav' and k in navfrom: return {'t':'C','n':'nav','from':navfrom[k],'x':0,'y':0}
        if s.get('n')=='proc' and k in ('03','04','05','06','07'): return {'t':'C','n':'proc','x':s['x'],'y':s['y']}
        return s
    p['sec']=[rep(s) for s in p['sec']]
    p['sec']=[opt(s) for s in p['sec']]
json.dump(P,open('compact2.json','w'),separators=(',',':'),ensure_ascii=False)
for k in sys.argv[1:]: print(json.dumps(P[k],separators=(',',':'),ensure_ascii=False))
