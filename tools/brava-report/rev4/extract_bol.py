import openpyxl, glob, json, datetime as dt, sys
files={'TQ-1222.25':'2eaeb838','TQ-1222.35':'668fce3c','TQ-1222.36':'ef8bc0e6','TQ-41004':'5d1ec713','TQ-6313.004':'3dcd390b'}
out={}
for tq,pre in files.items():
    f=glob.glob(f'/home/claude/bol2/{pre}*')[0]
    ws=openpyxl.load_workbook(f,data_only=True)['3 - Cronograma LB_0']
    marks={c.column:str(c.value) for c in ws[3] if c.value}
    cur=[c for c,v in marks.items() if 'CURVAS' in v][0]
    num=[c for c,v in marks.items() if 'APENAS O N' in v][0]
    per=[c for c,v in marks.items() if 'NO PER' in v][0]
    weeks=[];c=cur
    while isinstance(ws.cell(6,c).value,dt.datetime): weeks.append(ws.cell(6,c).value); c+=1
    nw=len(weeks)
    rows=[];r=7
    while ws.cell(r,2).value is not None:
        name=str(ws.cell(r,2).value).strip()
        cum=[ws.cell(r,cur+k).value for k in range(nw)]
        t=ws.cell(r,per-1).value
        hh=float(t) if isinstance(t,(int,float)) else 0.0
        bad=[x for x in cum if not isinstance(x,(int,float))]
        rows.append({'id':r-7,'name':name,'cum':[float(x) if isinstance(x,(int,float)) else None for x in cum],'hh':hh,'bad':len(bad)})
        r+=1
    out[tq]={'weeks':[w.strftime('%Y-%m-%d') for w in weeks],'rows':rows,'file':f.split('/')[-1]}
    nb=sum(x['bad'] for x in rows)
    leafhh=None
    print(tq,'semanas',nw,weeks[0].date(),weeks[0].strftime('%a'),'->',weeks[-1].date(),'| linhas',len(rows),'| valores não numéricos',nb,'| Hh raiz',round(rows[0]['hh'],1),'| max cum',max(max([v for v in x['cum'] if v is not None] or [0]) for x in rows))
json.dump(out,open('bol.json','w'))
