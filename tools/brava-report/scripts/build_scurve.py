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
def cum_near(b,d):
    ws=[dt.datetime.fromisoformat(w) for w in b['weeks']]; c=b['rows'][0]['cum']
    k=min(range(len(ws)),key=lambda i:(abs((ws[i]-d).total_seconds()),-i))
    return c[k] or 0.0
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
    W=sum(B[t]['rows'][0]['hh'] for t in tags); return round(100*sum(cum_near(B[t],st)*B[t]['rows'][0]['hh'] for t in tags)/W,2)
out={'points':pts,'status':st.strftime('%Y-%m-%dT%H:%M'),
 'real':{'all':wreal(list(B)),'ATI':wreal([t for t in B if unit[t]=='ATI']),'TAG':wreal([t for t in B if unit[t]=='TAG'])},
 'prev':{'all':wprev(list(B)),'ATI':wprev([t for t in B if unit[t]=='ATI']),'TAG':wprev([t for t in B if unit[t]=='TAG'])},
 'hh':{t:round(B[t]['rows'][0]['hh'],1) for t in B},
 'tanks':{t:[[w[:10],round(100*x,2)] for w,x in zip(B[t]['weeks'],B[t]['rows'][0]['cum']) if x is not None] for t in B}}

# ---- realizado acumulado reconstruído pelas datas reais do MS Project ----
# trabalho real (actualWork) de cada atividade distribuído por igual entre o início real e o término real
# (ou a data de status, se em andamento); ao fim bate com o % trabalho concluído do tanque.
FN={'TQ-1222.36':'TQ-1222_36','TQ-1222.25':'TQ-1222_25','TQ-1222.33':'TQ-1222_33','TQ-1222.35':'TQ-1222_35','TQ-41004':'TQ-41004','TQ-6313.004':'TQ-6313004'}
def real_curve(tag):
    J=json.load(open(BASE+"/full2/"+FN[tag]+".json"))['tasks']
    L=[t for t in J if not t['summary'] and t['active']]
    W=sum((t['work'] or 0) for t in L) or 1
    segs=[]
    for t in L:
        aw=t.get('actualWork') or 0
        if aw<=0: continue
        a=dt.datetime.fromisoformat((t.get('actualStart') or t['start'])[:16]); b=dt.datetime.fromisoformat((t.get('actualFinish') or '')[:16]) if t.get('actualFinish') else st
        if b>st: b=st
        if b<=a: b=a+dt.timedelta(hours=1)
        segs.append((a,b,aw))
    if not segs: return []
    d0=min(a for a,_,_ in segs); d=d0-dt.timedelta(days=d0.weekday()); out=[]
    while True:
        e=min(d+dt.timedelta(days=6,hours=23,minutes=59),st)
        v=sum(aw*max(0.0,min(1.0,(e-a).total_seconds()/(b-a).total_seconds())) for a,b,aw in segs)
        out.append([e.strftime('%Y-%m-%d'),round(100*v/W,2)])
        if e>=st: break
        d+=dt.timedelta(days=7)
    return out
RC={t:real_curve(t) for t in B}
out['tanksReal']=RC
def agg_real(tags,d):
    Wt=sum(B[t]['rows'][0]['hh'] for t in tags);acc=0
    for t in tags:
        v=0
        for dd_,x in RC[t]:
            if dd_<=d: v=x
        acc+=v*B[t]['rows'][0]['hh']
    return round(acc/Wt,2)
grid=sorted({x[0] for t in RC for x in RC[t]})
out['realSeries']=[{'d':g,'all':agg_real(list(B),g),'ATI':agg_real([t for t in B if unit[t]=='ATI'],g),'TAG':agg_real([t for t in B if unit[t]=='TAG'],g)} for g in grid]
json.dump(out,open(BASE+'/app/new/SC.json','w'))
print(len(pts),pts[0],pts[-1],out['real'],out['prev'])
