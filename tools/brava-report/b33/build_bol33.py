"""Monta o BOLETIM 01 - CURVA S do TQ-1222.33 no mesmo padrão dos demais (modelo REV1 enviado, layout de 68 semanas):
aba '3 - Cronograma LB_0' recebe o cronograma do TQ-1222.33 (559 linhas) e o trabalho semanal da LB0
(equivalente ao 'Uso do recurso' por semana), com as fórmulas de período e de curva estendidas até a última linha."""
import json, datetime as dt
import openpyxl
from openpyxl.formula.translate import Translator
from openpyxl.utils import get_column_letter as L
from copy import copy

SRC = '/home/claude/b33/bol33.xlsx'
OUT = '/home/claude/b33/BOLETIM 01 - CURVA S - TQ-1222.33 - ACOMPANHAMENTO REV2.xlsx'
C = json.load(open('/home/claude/b33/curve33.json'))
F = {t['id']: t for t in json.load(open('/home/claude/b33/tq33_full.json'))['tasks']}
DIA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

wb = openpyxl.load_workbook(SRC)
ws = wb['3 - Cronograma LB_0']
RAW0, NUM0, TOT, PER0, CUR0, NW = 7, 76, 144, 145, 214, 68
FIRST, LAST_TPL = 7, 282
rows = C['rows']
last = FIRST + len(rows) - 1


def num(v):
    s = f"{v:.2f}".rstrip('0').rstrip('.')
    return s.replace('.', ',')


def fmt_dur(d):
    if not d:
        return ''
    v, u = d['value'], d['units']
    if u in ('d', 'ed'):
        return f"{num(v)} dias"
    if u in ('h', 'eh'):
        return f"{num(v)} hrs"
    return f"{num(v)} {u}"


def fmt_dt(s):
    if not s:
        return 'ND'
    d = dt.datetime.fromisoformat(s)
    return f"{DIA[d.weekday()]} {d:%d/%m/%y %H:%M}"


ws.cell(6, RAW0).value = dt.datetime.fromisoformat(C['weeks'][0])

# estilos e fórmulas de referência: última linha do modelo
ref = LAST_TPL
for i, r in enumerate(rows):
    rr = FIRST + i
    t = F[r['id']]
    if rr > LAST_TPL:
        for c in range(1, CUR0 + NW + 1):
            src = ws.cell(ref, c)
            dst = ws.cell(rr, c)
            if src.has_style:
                dst._style = copy(src._style)
            if isinstance(src.value, str) and src.value.startswith('='):
                dst.value = Translator(src.value, origin=f"{L(c)}{ref}").translate_formula(f"{L(c)}{rr}")
        ws.row_dimensions[rr].height = ws.row_dimensions[ref].height
    ws.cell(rr, 2).value = '   ' * t['outlineLevel'] + t['name']
    ws.cell(rr, 3).value = fmt_dur(t['duration'])
    ws.cell(rr, 4).value = round(t['pctWork'] / 100, 4)
    ws.cell(rr, 5).value = fmt_dt(t['actualStart'])
    for k in range(NW):
        h = r['wk'][k] if r['id'] == 0 or t['active'] else 0
        ws.cell(rr, RAW0 + k).value = (num(h) + 'h') if h > 0 else None
        ws.cell(rr, NUM0 + k).value = round(h, 4) if h > 0 else None

# realizado do modelo (4% e 7% fixos) e trabalho realizado fixo: removidos
p = wb['2 - Planejamento LB_0']
for a in ('C8', 'D8', 'C12'):
    p[a].value = None
b = wb['1- BOLETIM']
b['A1'].value = 'BOLETIM 01\nREVITALIZAÇÃO TQ-1222.33'
wb.calculation.fullCalcOnLoad = True
wb.save(OUT)
print('linhas', len(rows), 'até a linha', last, '| 1ª semana', C['weeks'][0], '| Hh', rows[0]['hh'])
