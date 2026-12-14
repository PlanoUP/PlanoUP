"""Curva S agregada da carteira: previsto = boletins (curva acumulada da LB0), ponderado pelo Hh de cada boletim;
realizado = % trabalho concluído dos MPPs na data de status, com os mesmos pesos."""
import json, datetime as dt
import os as _os; BASE = _os.environ.get("BRAVA_BASE", "/home/claude")
B=json.load(open(BASE+'/rev4/bol.json'))
NR=json.load(open(BASE+'/app/new/NR.json'))
unit={n['tag']:n['unit'] for n in NR}; real={n['tag']:n['progress']['realizado'] for n in NR}
st=dt.datetime.fromisoformat(NR[0]['progress']['statusDate'])
def cum_at(b,d):
    ws=[dt.datetime.fromisoformat(w) for w in b['weeks']]; c=b['rows'][0]['cum']
    v=0.0
    for w,x in zip(ws,c):
        if w<=d and x is not None: v=x
    return v
starts=[dt.datetime.fromisoformat(b['weeks'][0]) for b in B.values()]
ends=[dt.datetime.fromisoformat(b['weeks'][-1]) for b in B.values()]
d=min(starts); d=d-dt.timedelta(days=d.weekday()) ; end=max(ends)+dt.timedelta(days=7)
pts=[]
while d<=end:
    row={'d':d.strftime('%Y-%m-%d')}
    for g,tags in (('all',list(B)),('ATI',[t for t in B if unit[t]=='ATI']),('TAG',[t for t in B if unit[t]=='TAG'])):
        W=sum(B[t]['rows'][0]['hh'] for t in tags)
        row[g]=round(100*sum(cum_at(B[t],d+dt.timedelta(days=6))*B[t]['rows'][0]['hh'] for t in tags)/W,2)
    pts.append(row); d+=dt.timedelta(days=7)
def wreal(tags):
    W=sum(B[t]['rows'][0]['hh'] for t in tags); return round(sum(real[t]*B[t]['rows'][0]['hh'] for t in tags)/W,2)
def wprev(tags):
    W=sum(B[t]['rows'][0]['hh'] for t in tags); return round(100*sum(cum_at(B[t],st)*B[t]['rows'][0]['hh'] for t in tags)/W,2)
out={'points':pts,'status':st.strftime('%Y-%m-%dT%H:%M'),
 'real':{'all':wreal(list(B)),'ATI':wreal([t for t in B if unit[t]=='ATI']),'TAG':wreal([t for t in B if unit[t]=='TAG'])},
 'prev':{'all':wprev(list(B)),'ATI':wprev([t for t in B if unit[t]=='ATI']),'TAG':wprev([t for t in B if unit[t]=='TAG'])},
 'hh':{t:round(B[t]['rows'][0]['hh'],1) for t in B},
 'tanks':{t:[[w[:10],round(100*x,2)] for w,x in zip(B[t]['weeks'],B[t]['rows'][0]['cum']) if x is not None] for t in B}}
json.dump(out,open(BASE+'/app/new/SC.json','w'))
print(len(pts),pts[0],pts[-1],out['real'],out['prev'])
