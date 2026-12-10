"""REV4 do Excel de acompanhamento: semanas e % previsto de cada tanque iguais aos do Boletim de Curva S.
- Semanas (linha 8) = semanas do boletim do tanque, a partir da semana que contém o 1º corte (06/12/2026).
- Previsto (atividade e resumos) = curva acumulada do boletim (aba '3 - Cronograma LB_0', bloco CURVAS).
- Resumos do realizado ponderados pelo trabalho (Hh do boletim), mesma regra da curva do boletim.
- Semana vigente de cada tanque = semana do boletim que contém a data de corte (MENU!E6).
TQ-1222.33 não tem boletim: aba mantida como estava (previsto por duração da LB0, semanas de domingo)."""
import json, re, datetime as dt, unicodedata
import openpyxl
from openpyxl.utils import get_column_letter as L
from copy import copy

SRC = '/home/claude/vba/src/ACOMP_REV3.xlsx'
OUT = '/home/claude/rev4/ACOMPANHAMENTO_SEMANAL_AVANCO_TANQUES_REV5.xlsx'
BOL = json.load(open('/home/claude/rev4/bol.json'))
PRIMEIRO_CORTE = dt.datetime(2026, 12, 6)
NSEM = 39
SHEETS = {'TQ-41004': ('01 - TQ-41004', 14), 'TQ-1222.25': ('02 - TQ-1222.25', 15), 'TQ-1222.33': ('03 - TQ-1222.33', 16),
          'TQ-1222.35': ('04 - TQ-1222.35', 17), 'TQ-1222.36': ('05 - TQ-1222.36', 18), 'TQ-6313.004': ('06 - TQ-6313.004', 19)}
HH_1222_33 = 39178.5  # trabalho da LB0 do MPP (sem boletim)
MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
DIA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']


def norm(s):
    s = unicodedata.normalize('NFKC', str(s or '')).replace('◆', '').strip()
    return re.sub(r'\s+', ' ', s)


wb = openpyxl.load_workbook(SRC)
log = {}

for tq, (sn, mrow) in SHEETS.items():
    ws = wb[sn]
    if tq not in BOL:
        log[tq] = 'sem boletim: aba mantida'
        continue
    b = BOL[tq]
    weeks = [dt.datetime.fromisoformat(w) for w in b['weeks']]
    rows = {r['id']: r for r in b['rows']}
    k0 = max(k for k, w in enumerate(weeks) if w <= PRIMEIRO_CORTE)
    assert PRIMEIRO_CORTE < weeks[k0] + dt.timedelta(days=7)
    ex_weeks, idx = [], []
    for j in range(NSEM):
        k = k0 + j
        if k < len(weeks):
            ex_weeks.append(weeks[k]); idx.append(k)
        else:
            ex_weeks.append(weeks[-1] + dt.timedelta(days=7 * (k - len(weeks) + 1))); idx.append(len(weeks) - 1)

    # ---- cabeçalho das semanas ----
    for j, w in enumerate(ex_weeks):
        c = 10 + 3 * j
        ws.cell(8, c).value = w
        fim = w + dt.timedelta(days=6)
        txt = f"{DIA[w.weekday()]} {w:%d/%m} a {DIA[fim.weekday()]} {fim:%d/%m}"
        if j >= len(weeks) - k0:
            txt += ' (após o boletim)'
        ws.cell(7, c + 1).value = txt

    # ---- peso Hh (coluna DW, oculta) ----
    dw = 127
    hdr = ws.cell(8, dw)
    hdr.value = 'Peso Hh (Boletim)'
    hdr.font = copy(ws.cell(8, 9).font); hdr.fill = copy(ws.cell(8, 9).fill); hdr.alignment = copy(ws.cell(8, 9).alignment)
    ws.column_dimensions[L(dw)].hidden = True
    ws.column_dimensions[L(dw)].width = 12

    nprev = nres = nmis = 0
    mism = []
    for r in range(9, ws.max_row + 1):
        tipo = ws.cell(r, 9).value
        if tipo not in ('Previsto', 'Realizado', 'Previsto (resumo)', 'Realizado (resumo)'):
            continue
        tid = ws.cell(r, 1).value
        br = rows.get(int(tid))
        if br is None or norm(br['name']) != norm(ws.cell(r, 4).value):
            nmis += 1; mism.append((r, tid, ws.cell(r, 4).value, br and br['name']))
            continue
        ws.cell(r, dw).value = round(br['hh'], 4)
        ws.cell(r, dw).number_format = '0.00'
        if tipo.startswith('Previsto'):
            cum = [x if x is not None else 0.0 for x in br['cum']]
            for j in range(NSEM):
                cell = ws.cell(r, 10 + 3 * j)
                cell.value = round(min(1.0, max(0.0, cum[idx[j]])), 6)
            ws.cell(r, 8).value = round(min(1.0, cum[k0 - 1]), 6) if k0 > 0 else 0.0
            nprev += 1
        elif tipo == 'Realizado (resumo)':
            # pesos do realizado = Hh do boletim (em vez da duração)
            for c in [8] + [10 + 3 * j for j in range(NSEM)]:
                v = ws.cell(r, c).value
                if isinstance(v, str) and v.startswith('='):
                    ws.cell(r, c).value = v.replace('$E$', '$DW$')
            fj = ws.cell(r, 10).value
            m = re.search(r'\$I\$(\d+):\$I\$(\d+)', fj)
            a, z = m.group(1), m.group(2)
            ws.cell(r, 8).value = (f'=IFERROR(SUMPRODUCT(--($I${a}:$I${z}="Realizado"),$DW${a}:$DW${z},H${a}:H${z})'
                                   f'/SUMIFS($DW${a}:$DW${z},$I${a}:$I${z},"Realizado"),IFERROR(AVERAGEIFS(H${a}:H${z},$I${a}:$I${z},"Realizado"),""))')
            nres += 1

    # ---- semana vigente via MENU (coluna O) ----
    ws['C5'].value = f"=IFERROR(INDEX($9:$9,'00 - MENU'!$O${mrow}),\"\")"
    ws['F5'].value = f"=IFERROR(INDEX($10:$10,'00 - MENU'!$O${mrow}),\"\")"
    for cf in ws.conditional_formatting:
        if str(cf.sqref).startswith('J7:'):
            for rule in cf.rules:
                rule.formula = [f"COLUMN()-MOD(COLUMN()-10,3)='00 - MENU'!$O${mrow}"]
    for j in range(NSEM):
        lab = ws.cell(7, 10 + 3 * j)
        if isinstance(lab.value, str) and lab.value.startswith('SEM'):
            pass
    d3 = ws['D3'].value or ''
    ws['D3'].value = (f"Referência do previsto: {b['file'].split('-', 1)[1].replace('_', ' ').replace('.xlsx', '')} — curva acumulada da LB0 por "
                      f"trabalho (Hh), semanas do boletim ({DIA[weeks[0].weekday()]} a {DIA[(weeks[0] + dt.timedelta(days=6)).weekday()]})   |   "
                      "Indicador do realizado: % Concluída (duração) por atividade; resumos ponderados por Hh")
    log[tq] = dict(primeira=f'{ex_weeks[0]:%d/%m/%Y}', ultima_boletim=b['weeks'][-1], semanas_boletim=len(weeks) - k0,
                   previsto_linhas=nprev, resumos_realizado=nres, sem_correspondencia=nmis, exemplos=mism[:3])

# ---------------- MENU ----------------
m = wb['00 - MENU']
for tq, (sn, mrow) in SHEETS.items():
    rng = f"'{sn}'!$J$8:$DV$8"
    m[f'O{mrow}'].value = f"=LOOKUP(2,1/(ISNUMBER({rng})*({rng}<=CORTE)),COLUMN({rng}))"
    m[f'P{mrow}'].value = f"=LOOKUP(2,1/(ISNUMBER({rng})*({rng}<=CORTE_BASE)),COLUMN({rng}))"
    hh = BOL[tq]['rows'][0]['hh'] if tq in BOL else HH_1222_33
    m[f'Q{mrow}'].value = round(hh, 2)
m['Q13'].value = 'peso (Hh LB0)'
m['G6'].value = ('Data de corte do acompanhamento. Em cada tanque, a semana vigente é a semana do Boletim de Curva S que contém esta data; '
                 'semanas posteriores ficam bloqueadas para preenchimento.')
m['E9'].value = 'Boletim Curva S (LB0)'
m['G9'].value = ('Previsto semanal = curva acumulada do Boletim 01 - Curva S de cada tanque (trabalho da LB0 por semana, "Uso do recurso"), '
                 'atividade por atividade, nas semanas do boletim.')
m['E10'].value = 'Ponderada p/ trabalho (Hh)'
m['G10'].value = ('Resumos e totais ponderados pelo trabalho (Hh da LB0) das atividades executáveis, a mesma regra da curva do boletim. '
                  'Atividades sem Hh no boletim não pesam no resumo.')
m['C20'].value = '6 tanques — ponderado pelo trabalho (Hh da LB0) de cada tanque'

wb.calculation.fullCalcOnLoad = True
wb.save(OUT)
print(json.dumps(log, ensure_ascii=False, indent=1, default=str))
