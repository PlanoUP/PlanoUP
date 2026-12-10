import json, openpyxl, datetime as dt
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
T=json.load(open('k.json'))['tasks']; U={t['uid']:t for t in T}; I={t['id']:t for t in T}
rows=json.load(open('rows63.json')); R={x['id']:x for x in rows}
LIM='2026-12-09T23:59'; C='2026-12-13T23:59'
def anc(t):
    a=[]
    while t['parent'] in U: t=U[t['parent']]; a.append(t['id'])
    return a
up=[x for x in rows if x['M'] is not None and x['M']*100>x['mpp']+0.5]
apply=[x for x in up if x['st']<=LIM]; hold=[x for x in up if x['st']>LIM]
upids={x['id'] for x in up}
fase=[]
red=[x for x in rows if x['M'] is not None and x['M']*100<x['mpp']-0.5]
faseids={x['id'] for x in fase}
pend=[x for x in rows if x['M'] is None and x['act'] and x['mpp']<100 and (x['st']<=C or x['mpp']>0) and x['id'] not in faseids]
# efetivo apos aplicar (sem fase inicial)
def eff(p):
    x=R.get(p)
    if x and x['M'] is not None and x['st']<=LIM: return max(x['M'],I[p]['pctComplete']/100)
    return I[p]['pctComplete']/100
def alerta(x):
    inc=[p for p in x['preds'] if not I[p]['milestone'] and eff(p)<1 and p not in faseids]
    incf=[p for p in x['preds'] if p in faseids]
    a=[]
    if inc: a.append('Predecessora(s) não concluída(s): '+', '.join(f"{p} ({round(eff(p)*100)}%)" for p in inc))
    if incf: a.append('Predecessora na fase inicial (pré-parada/liberação): '+', '.join(map(str,incf)))
    return ' | '.join(a)
for x in apply+hold: x['alerta']=alerta(x)
print('apply',len(apply),'hold',len(hold),'fase',len(fase),'pend',len(pend),'alertas',sum(1 for x in apply if x['alerta']))
json.dump({'apply':[x['id'] for x in apply],'hold':[x['id'] for x in hold],'fase':[x['id'] for x in fase],'pend':[x['id'] for x in pend]},open('plan.json','w'))
def d(s): return dt.datetime.fromisoformat(s) if s else None
wb=openpyxl.Workbook(); H=Font(bold=True,color='FFFFFF'); F=PatternFill('solid',fgColor='1F3864'); th=Side(style='thin',color='BFBFBF')
def sheet(ws,title,hdr,data,widths,fmt):
    ws.append([title]); ws['A1'].font=Font(bold=True,size=13)
    ws.append(['Cronograma: TQ-6313.004 ACOMPANHAMENTO REV0 (status 29/11/2026)  |  Acompanhamento: REV6, SEM 02 (qui 10/12 a qua 16/12)']); ws.append([]); ws.append(hdr)
    for c in range(1,len(hdr)+1):
        ce=ws.cell(4,c); ce.font=H; ce.fill=F; ce.alignment=Alignment(wrap_text=True,vertical='center')
    for row in data: ws.append(row)
    for r in ws.iter_rows(min_row=5,max_row=ws.max_row):
        for ce in r: ce.border=Border(top=th,bottom=th,left=th,right=th); ce.alignment=Alignment(wrap_text=True,vertical='top')
    for i,w in enumerate(widths,1): ws.column_dimensions[get_column_letter(i)].width=w
    for r in range(5,ws.max_row+1):
        for c,f in fmt.items(): ws.cell(r,c).number_format=f
    ws.freeze_panes='A5'; ws.auto_filter.ref=f"A4:{get_column_letter(len(hdr))}{ws.max_row}"
DF='dd/mm/yy hh:mm'; P='0%'
hdr=['ID','ID exclusivo','EAP','Atividade','Pacote','Início (MPP)','Término (MPP)','% no MPP','% lançado (SEM 02)','Linha na aba 06','Alerta']
w=[6,9,11,44,48,15,15,9,11,9,48]
ws=wb.active; ws.title='1 - Macro lança'
sheet(ws,f'TQ-6313.004 — lançadas pela macro, avanço até 09/12 ({len(apply)})',hdr,[[x['id'],x['uid'],x['eap'],x['name'],x['path'],d(x['st']),d(x['fi']),x['mpp']/100,x['M'],x['row'],x['alerta']] for x in apply],w,{6:DF,7:DF,8:P,9:P})
for r in range(5,ws.max_row+1):
    if ws.cell(r,11).value:
        for c in range(1,12): ws.cell(r,c).fill=PatternFill('solid',fgColor='FFF2CC')
ws=wb.create_sheet('2 - Aguardando data real')
sheet(ws,f'TQ-6313.004 — lançadas pela contratada, programadas após 09/12 ({len(hold)})',hdr,[[x['id'],x['uid'],x['eap'],x['name'],x['path'],d(x['st']),d(x['fi']),x['mpp']/100,x['M'],x['row'],x['alerta']] for x in hold],w,{6:DF,7:DF,8:P,9:P})
hdr3=['ID','ID exclusivo','EAP','Atividade','Pacote','Início (MPP)','Término (MPP)','% no MPP','Marco','Linha na aba 06']
ws=wb.create_sheet('3 - Reduções (não lançadas)')
sheet(ws,f'TQ-6313.004 — lançamentos MENORES que o cronograma ({len(red)}) — não lançados sem sua autorização',['ID','ID exclusivo','EAP','Atividade','Pacote','Início (MPP)','Término (MPP)','% no MPP','% lançado (SEM 02)','Linha na aba 06','Início real (MPP)','Término real (MPP)'],[[x['id'],x['uid'],x['eap'],x['name'],x['path'],d(x['st']),d(x['fi']),x['mpp']/100,x['M'],x['row'],d(x['ast']),d(x['afi'])] for x in red],w+[15],{6:DF,7:DF,8:P,9:P,11:DF,12:DF})
hdr4=['ID','ID exclusivo','EAP','Atividade','Pacote','Início (MPP)','Término (MPP)','% no MPP','% previsto LB0 (SEM 02)','Linha na aba 06']
ws=wb.create_sheet('4 - Sem lançamento')
sheet(ws,f'TQ-6313.004 — programadas até 13/12 sem lançamento da contratada ({len(pend)})',hdr4,[[x['id'],x['uid'],x['eap'],x['name'],x['path'],d(x['st']),d(x['fi']),x['mpp']/100,x['prev'],x['row']] for x in pend],w,{6:DF,7:DF,8:P,9:P})
wb.save('TQ-6313.004_LINHAS_PARA_ATUALIZAR_SEM02.xlsx')
json.dump({'apply':apply,'hold':hold,'fase':fase,'red':red},open('sel.json','w'),default=str)
for x in apply:
    if x['alerta']: print(x['id'],x['name'][:35],'|',x['alerta'])
print('red',[(x['id'],x['mpp'],x['M']) for x in red])
