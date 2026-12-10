import json, openpyxl, datetime as dt
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
T=json.load(open('c.json'))['tasks']; U={t['uid']:t for t in T}; I={t['id']:t for t in T}
rows=json.load(open('rows33.json')); R={x['id']:x for x in rows}
src=openpyxl.load_workbook('r6.xlsx',read_only=True)['03 - TQ-1222.33']
eap={}
for r in src.iter_rows(min_row=9,values_only=True):
    if r[8]=='Realizado': eap[r[0]]=r[2]
def path(i):
    t=I[i]; p=[]
    while t['parent'] in U: t=U[t['parent']]; p.append(t['name'])
    return ' < '.join(p[:2])
def d(s): return dt.datetime.fromisoformat(s) if s else None
def eff(p):
    x=R.get(p); return (x['M'] if x and x['M'] is not None else I[p]['pctComplete']/100)
C='2026-12-13T23:59'
up=[x for x in rows if x['M'] is not None and x['M']*100>x['mpp']+0.5]
pend=[x for x in rows if x['M'] is None and x['act'] and x['mpp']<100 and (x['st']<=C or x['mpp']>0)]
def alerta(x):
    a=[]
    inc=[p for p in x['preds'] if not I[p]['milestone'] and eff(p)<1]
    if inc: a.append('Predecessora(s) não concluída(s): '+', '.join(f"{p} ({round(eff(p)*100)}%)" for p in inc))
    if x['st']>C and x['M']>=1: a.append('Concluída antes do programado (início '+d(x['st']).strftime('%d/%m/%y')+') — confirmar')
    return ' | '.join(a)
wb=openpyxl.Workbook()
H=Font(bold=True,color='FFFFFF'); F=PatternFill('solid',fgColor='1F3864'); thin=Side(style='thin',color='BFBFBF')
def sheet(ws,title,hdr,data,widths):
    ws.append([title]); ws['A1'].font=Font(bold=True,size=13)
    ws.append(['Cronograma: TQ-1222.33 ACOMPANHAMENTO REV0 (status 29/11)  |  Acompanhamento: REV6, SEM 02 (corte 13/12/2026)'])
    ws.append([]); ws.append(hdr)
    for c in range(1,len(hdr)+1):
        ce=ws.cell(4,c); ce.font=H; ce.fill=F; ce.alignment=Alignment(wrap_text=True,vertical='center')
    for row in data: ws.append(row)
    for r in ws.iter_rows(min_row=5,max_row=ws.max_row):
        for ce in r:
            ce.border=Border(top=thin,bottom=thin,left=thin,right=thin); ce.alignment=Alignment(wrap_text=True,vertical='top')
    for i,w in enumerate(widths,1): ws.column_dimensions[get_column_letter(i)].width=w
    ws.freeze_panes='A5'; ws.auto_filter.ref=f"A4:{get_column_letter(len(hdr))}{ws.max_row}"
ws=wb.active; ws.title='1 - Atualizar no Project'
hdr=['ID','ID exclusivo','EAP','Atividade','Pacote','Início (MPP)','Término (MPP)','% no MPP','% no acompanhamento (SEM 02)','Linha na aba 03','Alerta']
data=[[x['id'],x['uid'],eap.get(x['id']),x['name'],path(x['id']),d(x['st']),d(x['fi']),x['mpp']/100,x['M'],x['row'],alerta(x)] for x in up]
sheet(ws,'TQ-1222.33 — atividades a avançar no cronograma ('+str(len(up))+')',hdr,data,[6,9,10,46,46,15,15,10,14,9,50])
for r in range(5,ws.max_row+1):
    ws.cell(r,6).number_format=ws.cell(r,7).number_format='dd/mm/yy hh:mm'
    ws.cell(r,8).number_format=ws.cell(r,9).number_format='0%'
    if ws.cell(r,11).value: 
        for c in range(1,12): ws.cell(r,c).fill=PatternFill('solid',fgColor='FFF2CC')
ws2=wb.create_sheet('2 - Sem lançamento')
hdr2=['ID','ID exclusivo','EAP','Atividade','Pacote','Início (MPP)','Término (MPP)','% no MPP','% previsto LB0 (SEM 02)','Linha na aba 03','Situação']
data2=[[x['id'],x['uid'],eap.get(x['id']),x['name'],path(x['id']),d(x['st']),d(x['fi']),x['mpp']/100,x['prev'],x['row'],
        ('Término programado já passou' if x['fi']<='2026-12-10' else 'Em execução pelo programado')+(' (marco)' if x['ms'] else '')] for x in pend]
sheet(ws2,'TQ-1222.33 — programadas até 13/12 sem lançamento da contratada ('+str(len(pend))+')',hdr2,data2,[6,9,10,46,46,15,15,10,14,9,30])
for r in range(5,ws2.max_row+1):
    ws2.cell(r,6).number_format=ws2.cell(r,7).number_format='dd/mm/yy hh:mm'
    ws2.cell(r,8).number_format=ws2.cell(r,9).number_format='0%'
wb.save('TQ-1222.33_LINHAS_PARA_ATUALIZAR_SEM02.xlsx')
print(len(up),len(pend),sum(1 for x in data if x[10]))
from collections import Counter
print(Counter(x[10] for x in data2))
