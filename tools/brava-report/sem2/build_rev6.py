"""REV6: controle de avanço passa a contar a partir da SEM 02 (semana de 10/12/2026).
Lançamentos da contratada feitos na SEM 01 (col. J) são transferidos para a SEM 02 (col. M);
SEM 01 fica oculta; data de corte = 10/12/2026."""
import openpyxl, datetime as dt, json, sys
from openpyxl.comments import Comment
SRC, OUT = sys.argv[1], sys.argv[2]
wb = openpyxl.load_workbook(SRC)
log = {}
for sn in wb.sheetnames[1:7]:
    s = wb[sn]; mov = []
    for r in range(9, s.max_row + 1):
        if s.cell(r, 9).value != 'Realizado':
            continue
        v = s.cell(r, 10).value
        if v is None or isinstance(v, str):
            continue
        if s.cell(r, 13).value is not None:
            raise SystemExit(f'{sn} linha {r}: SEM 02 já preenchida')
        s.cell(r, 13).value = v
        s.cell(r, 10).value = None
        mov.append((r, s.cell(r, 1).value, v))
        # observações da SEM 01 (col. K) também vão para a SEM 02 (col. N)
        k = s.cell(r, 11).value
        if k not in (None, ''):
            s.cell(r, 14).value = k; s.cell(r, 11).value = None
    for col in ('J', 'K', 'L'):
        s.column_dimensions[col].hidden = True
    log[sn] = len(mov)
m = wb['00 - MENU']
m['E6'].value = dt.datetime(2026, 12, 10)
m['G6'].value = ('Data de corte do acompanhamento. Em cada tanque, a semana vigente é a semana do Boletim de Curva S que contém esta data; '
                 'semanas posteriores ficam bloqueadas para preenchimento. Controle iniciado em 10/12/2026 (SEM 02): a SEM 01 fica oculta '
                 'e os lançamentos feitos nela pela contratada foram transferidos para a SEM 02. Ponto de partida = "Avanço inicial" (MPP de 29/11).')
wb.calculation.fullCalcOnLoad = True
wb.save(OUT)
print(json.dumps(log))
