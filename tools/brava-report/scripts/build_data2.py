"""Gera os conjuntos de dados da apresentação (wR, NR, OR, IR, CR, xR) a partir dos 6 MPPs de acompanhamento.
Mantém o mesmo formato dos dados anteriores e acrescenta LB, % previsto (campo Texto10 '% Previsto') e
% realizado (% trabalho concluído)."""
import json, re, unicodedata, sys
import os as _os; BASE = _os.environ.get("BRAVA_BASE", "/home/claude")
from datetime import datetime, timedelta

FULL = BASE+"/full2"
OLD = BASE+"/app"
OUT = BASE+"/app/new"

TANKS = [  # ordem e identificação iguais às da versão anterior
    ("TQ-1222.36", "TQ-1222_36", "ATI"), ("TQ-1222.25", "TQ-1222_25", "ATI"), ("TQ-1222.33", "TQ-1222_33", "ATI"),
    ("TQ-1222.35", "TQ-1222_35", "ATI"), ("TQ-41004", "TQ-41004", "TAG"), ("TQ-6313.004", "TQ-6313004", "TAG"),
]
MASTER = json.load(open(BASE+"/full2/MASTER.json"))
BOL = json.load(open(BASE+"/rev4/bol.json"))
OLD_NR = {n["tag"]: n for n in json.load(open(f"{OLD}/data_NR.json"))}
OLD_OR = json.load(open(f"{OLD}/data_OR.json"))

D = lambda s: datetime.fromisoformat(s[:16]) if s else None
iso = lambda d: d.strftime("%Y-%m-%dT%H:%M")


def num(v, dec=2):
    s = f"{v:.{dec}f}".rstrip("0").rstrip(".")
    return s.replace(".", ",") if s else "0"


def fmt_dur(d):
    if d is None:
        return None
    v, u = d["value"], d["units"]
    if u in ("h", "eh"):
        return f"{num(v)} h"
    if u in ("d", "ed"):
        return f"{num(v)} dia" if abs(v - 1) < 1e-9 else f"{num(v)} dias"
    if u in ("m", "em"):
        return f"{num(v)} min"
    if u in ("w", "ew"):
        return f"{num(v)} sem"
    return f"{num(v)} {u}"


def dur_h(d):
    if d is None:
        return 0.0
    v, u = d["value"], d["units"]
    return {"h": v, "eh": v, "d": v * 24, "ed": v * 24, "m": v / 60, "em": v / 60, "w": v * 168, "ew": v * 168}.get(u, v)


def pct(s):
    if s is None:
        return None
    m = re.search(r"-?[\d.,]+", s)
    return float(m.group(0).replace(",", ".")) if m else None


def norm(s):
    s = unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().upper()
    return re.sub(r"\s+", " ", s).strip()


# ---------- componente 3D (mesma lógica da versão anterior: nome da atividade; senão o resumo da EAP) ----------
NAME2COMP = {}
for tag, nodes in OLD_OR.items():
    for n in nodes.values():
        if n.get("component") and n.get("componentSource") == "nome da atividade":
            NAME2COMP.setdefault(norm(n["name"]), set()).add(n["component"])
NAME2COMP = {k: next(iter(v)) for k, v in NAME2COMP.items() if len(v) == 1}
RULES = [  # ordem importa: o mais específico primeiro
    ("escadas", [r"\bESCADA"]),
    ("plataformas", [r"PLATAFORMA", r"PASSARELA", r"PASSADICO", r"GUARDA-CORPO", r"CORRIMA"]),
    ("teto", [r"\bTETO\b", r"SELO", r"RESPIRADOR", r"ESCOTILHA", r"VENTILADOR", r"PERNAS DE SUSTENTACAO", r"DRENO FLEXIVEL"]),
    ("costado", [r"COSTADO", r"CHAPA DEFLETORA", r"BOCAL DO AGITADOR", r"CONTRAVENTAMENTO"]),
    ("fundo", [r"\bFUNDO DO TANQUE", r"CHAPAS? ANULAR", r"CHAPAS CENTRAIS", r"\bFUNDO\b(?!.*N ?2630)"]),
]


def classify(name):
    k = norm(name)
    if k in NAME2COMP:
        return NAME2COMP[k]
    for comp, pats in RULES:
        if any(re.search(p, k) for p in pats):
            return comp
    return None


# ---------- carga ----------
def load(fname):
    return json.load(open(f"{FULL}/{fname}.json"))


master_by_tag = {t["name"]: t for t in MASTER["tasks"]}

wR_status, NR, OR, IR, CR, xR, REPORT = [], [], {}, {}, [], [], []

for ti, (tag, fname, unit) in enumerate(TANKS):
    d = load(fname)
    props, tasks = d["props"], d["tasks"]
    off = (ti + 1) * 10000
    U = lambda u: None if u is None else u + off
    byuid = {t["uid"]: t for t in tasks}
    children = {}
    for t in tasks:
        if t["parent"] is not None and t["parent"] in byuid:
            children.setdefault(t["parent"], []).append(t["uid"])
    for k in children:
        children[k].sort(key=lambda u: byuid[u]["id"])
    root = next(t for t in tasks if t["id"] == 0)
    status = D(props["statusDate"])

    def ancestors(t):
        out = []
        while t["parent"] is not None and t["parent"] in byuid:
            t = byuid[t["parent"]]
            out.append(t)
        return out

    def leaves_under(uid, active_only=True):
        out = []
        stack = [uid]
        while stack:
            u = stack.pop()
            t = byuid[u]
            if t["summary"] and children.get(u):
                stack.extend(children[u])
            elif (t["active"] or not active_only):
                out.append(t)
        return out

    # -------- realizado / previsto --------
    note36 = None
    real = root["pctWork"]
    b = BOL[tag]
    wks = [datetime.fromisoformat(w) for w in b["weeks"]]
    # semana do boletim mais próxima da data de status: é a regra do campo "% Previsto" (Texto10) do MPP
    k = min(range(len(wks)), key=lambda i: (abs((wks[i] - status).total_seconds()), -i))
    BWEEK = wks[k]
    bprev = {}
    for r in b["rows"]:
        t = next((x for x in tasks if x["id"] == r["id"]), None)
        if t is not None and r["cum"][k] is not None and norm(t["name"])[:25] == norm(r["name"])[:25]:
            bprev[t["uid"]] = round(100 * r["cum"][k], 2)
    PREV = lambda t: bprev.get(t["uid"], pct(t["cf"].get("TEXT10")))
    prev = bprev.get(root["uid"])
    text10 = pct(root["cf"].get("TEXT10"))
    prev_src = f"Boletim 01 - Curva S (curva acumulada da LB0), semana de {BWEEK.strftime('%d/%m/%Y')}"
    real_src = "% trabalho concluído do MPP"
    print(tag, "boletim casou", len(bprev), "de", len(tasks), "| prev", prev, "| Texto10", text10, "| semana", BWEEK.date())
    if False:
        # o arquivo enviado veio sem avanço (status 05/11, sem datas reais, sem % Previsto).
        # O MASTER, salvo 1 min antes, traz o subprojeto com 72% de trabalho concluído.
        m = master_by_tag.get(tag)
        real = float(m["wpct"]) if m else real
        real_src = "% trabalho concluído do CRONOGRAMA GERAL - MASTER (subprojeto)"
        # % previsto pela mesma regra do campo Texto10: LB linear até a data de status, ponderado pelo trabalho da LB
        status = datetime(2026, 11, 29, 23, 59)
        W = P = 0.0
        for t in leaves_under(root["uid"]):
            if t["milestone"] or not t["baselineStart"]:
                continue
            bs, bf = D(t["baselineStart"]), D(t["baselineFinish"])
            fr = 1.0 if status >= bf else (0.0 if status <= bs else (status - bs) / (bf - bs))
            w = t["baselineWork"] or 0
            W += w
            P += w * fr
        prev = round(100 * P / W) if W else None
        prev_src = "calculado com a regra do campo '% Previsto' (LB linear até 29/11/2026, ponderada pelo trabalho da LB)"
        note36 = ("O arquivo TQ-1222.36 recebido está sem avanço (data de status 05/11/2026, nenhuma data real, "
                  "campo % Previsto vazio). O realizado (72%) vem do CRONOGRAMA GERAL - MASTER; o previsto foi calculado "
                  "pela mesma regra do campo % Previsto, com status 29/11/2026.")
    wR_status.append(status)

    # -------- críticas (folga total <= 0, critério gravado no arquivo) --------
    crit_leaves = [t for t in tasks if t["active"] and not t["summary"] and t["critical"]]
    crit_uids = {t["uid"] for t in crit_leaves}

    # -------- componentes --------
    comp = {}
    for t in tasks:
        c = classify(t["name"])
        if c:
            comp[t["uid"]] = (c, "nome da atividade")
    for t in tasks:
        if t["uid"] in comp:
            continue
        for a in ancestors(t):
            if a["uid"] in comp and a["outlineLevel"] >= 3:
                comp[t["uid"]] = (comp[a["uid"]][0], f"EAP — resumo '{a['name']}'")
                break

    # -------- OR --------
    succs = {}
    for t in tasks:
        for p in t["preds"]:
            succs.setdefault(p["uid"], []).append({"uid": U(t["uid"]), "id": str(t["id"]), "type": p["type"], "lag": p["lag"]})
    nodes = {}
    for t in tasks:
        ts_h = t["totalSlackH"]
        c = comp.get(t["uid"])
        nodes[str(U(t["uid"]))] = {
            "uid": U(t["uid"]), "id": t["id"], "name": t["name"],
            "wbs": "1" if t["id"] == 0 else "1." + (t["wbs"] or ""), "level": t["outlineLevel"] + 3,
            "summary": t["summary"], "milestone": t["milestone"], "start": t["start"], "finish": t["finish"],
            "duration": fmt_dur(t["duration"]), "durationRaw": t["duration"],
            "totalSlack": fmt_dur(t["totalSlack"]), "totalSlackH": None if ts_h is None else round(ts_h, 2),
            "freeSlack": fmt_dur(t["freeSlack"]), "critical": t["critical"], "constraint": t["constraint"],
            "deadline": t["deadline"], "parent": U(t["parent"]) if t["id"] != 0 else None,
            "children": [U(u) for u in children.get(t["uid"], [])],
            "preds": [{"uid": U(p["uid"]), "id": str(byuid[p["uid"]]["id"]), "type": p["type"], "lag": p["lag"]} for p in t["preds"] if p["uid"] in byuid],
            "succs": succs.get(t["uid"], []), "resources": sorted(set(t["resources"])), "active": t["active"],
            "baselineStart": t["baselineStart"], "baselineFinish": t["baselineFinish"],
            "actualStart": t["actualStart"], "actualFinish": t["actualFinish"],
            "previsto": PREV(t), "realizado": t["pctWork"],
            "component": c[0] if c else None, "componentSource": c[1] if c else None,
        }
    OR[tag] = nodes

    # -------- localizar estruturas --------
    def find(name, lvl=None, milestone=None):
        for t in tasks:
            if norm(t["name"]) == norm(name) and (lvl is None or t["outlineLevel"] == lvl) and (milestone is None or t["milestone"] == milestone) and t["active"]:
                return t
        return None

    pre, par, pos = find("PRÉ-PARADA", 1), find("PARADA", 1), find("PÓS-PARADA", 1)
    hold = find("HOLD POINT", milestone=True)
    deliv = find("Término da Pós-Parada", milestone=True)
    endpar = find("Término da Parada", milestone=True)

    def seg(t):
        return {"uid": U(t["uid"]), "id": t["id"], "name": t["name"], "start": t["start"], "finish": t["finish"],
                "duration": fmt_dur(t["duration"]), "milestone": t["milestone"], "critical": t["critical"]}

    def merge(iv):
        iv = sorted(iv)
        out = []
        for a, b in iv:
            if out and a <= out[-1][1]:
                out[-1][1] = max(out[-1][1], b)
            else:
                out.append([a, b])
        return out

    ROWS = [
        ("pre", "Pré-parada", "bar", "PRÉ-PARADA", [pre]),
        ("lib", "Liberação operacional", "bar", "PARADA", [find("LIBERAÇÃO OPERACIONAL", 2)]),
        ("plano", "Plano de inspeção", "bar", "PARADA", [find("PLANO DE INSPEÇÃO")]),
        ("hold", "Hold Point", "milestone", "PARADA", [hold]),
        ("atend", "Atendimento ao plano de inspeção", "bar", "PARADA", [find("ATENDIMENTO AO PLANO DE INSPEÇÃO")]),
        ("rri", "Recomendações (RRI)", "bar", "PARADA", [find("RECOMENDAÇÕES DE INSPEÇÃO (RRI)")]),
        ("back", "Backlog · válvulas", "multi", "PARADA", [find("SERVIÇOS DE BACKLOG"), find("MANUTENÇÃO DE VÁLVULAS")]),
        ("disc", "Demais disciplinas", "multi", "PARADA", [find(n, 3) for n in ("MECÂNICA", "ELÉTRICA", "INSTRUMENTAÇÃO", "AUTOMAÇÃO", "CIVIL")]),
        ("melh", "Melhorias", "bar", "PARADA", [find("MELHORIAS", 2)]),
        ("ret", "Retorno operacional", "bar", "PARADA", [find("RETORNO OPERACIONAL", 2)]),
        ("endpar", "Término da parada", "milestone", "PARADA", [endpar]),
        ("pos", "Pós-parada · comissionamento", "bar", "PÓS-PARADA", [pos]),
        ("entrega", "Entrega operacional", "milestone", "PÓS-PARADA", [deliv]),
    ]
    macro, row_of = [], {}
    for key, label, kind, group, segs in ROWS:
        segs = [s for s in segs if s]
        if not segs:
            continue
        lv = []
        for s in segs:
            lv += leaves_under(s["uid"]) if s["summary"] else [s]
            for x in ([s] + (leaves_under(s["uid"]) if s["summary"] else [])):
                row_of.setdefault(x["uid"], key)
            for a in [s]:
                stack = [a["uid"]]
                while stack:
                    u = stack.pop()
                    row_of.setdefault(u, key)
                    stack += children.get(u, [])
        cl = [t for t in lv if t["uid"] in crit_uids]
        macro.append({
            "key": key, "label": label, "kind": kind, "group": group, "segments": [seg(s) for s in segs],
            "start": min(s["start"] for s in segs), "finish": max(s["finish"] for s in segs),
            "baselineStart": min((s["baselineStart"] for s in segs if s["baselineStart"]), default=None),
            "baselineFinish": max((s["baselineFinish"] for s in segs if s["baselineFinish"]), default=None),
            "activityCount": len(lv), "criticalCount": len(cl),
            "criticality": "nenhuma" if not cl else ("total" if len(cl) == len(lv) else "parcial"),
            "criticalIntervals": merge([[t["start"], t["finish"]] for t in cl]),
        })

    # -------- caminho determinante (retroativo a partir da entrega) --------
    def eff_preds(t):
        """Predecessores do próprio nó; se não tiver, os herdados do resumo mais próximo que tiver."""
        if t["preds"]:
            return t["preds"], None
        for a in ancestors(t):
            if a["preds"]:
                return a["preds"], a
        return [], None

    def gap_h(p, t):
        pt = byuid[p["uid"]]
        pd = D(pt["finish"] if p["type"] in ("FS", "FF") else pt["start"])
        sd = D(t["start"] if p["type"] in ("FS", "SS") else t["finish"])
        lag = (p["lag"] or {"value": 0, "units": "h"})
        lagh = dur_h(lag)
        return (sd - pd).total_seconds() / 3600 - lagh

    dnodes, dedges, dnotes = [], [], {}
    seen = set()
    cur = deliv
    guard = 0
    while cur is not None and guard < 2000:
        guard += 1
        if cur["uid"] in seen:
            break
        seen.add(cur["uid"])
        dnodes.append(U(cur["uid"]))
        # tarefa já iniciada: origem da sequência remanescente
        if cur["actualStart"] and not cur["summary"] and cur is not deliv and cur["pctWork"] < 100:
            dnotes[str(U(cur["uid"]))] = "atividade já iniciada (data de início real) — origem da sequência remanescente"
            break
        ps, via = eff_preds(cur)
        cands = []
        for p in ps:
            if p["uid"] not in byuid:
                continue
            g = gap_h(p, cur)
            if g >= -0.05:
                cands.append((g, p))
        if not cands:
            c = cur["constraint"]
            if c:
                tn = {"START_NO_EARLIER_THAN": "Não iniciar antes de", "MUST_START_ON": "Deve iniciar em",
                      "FINISH_NO_EARLIER_THAN": "Não terminar antes de"}.get(c["type"], c["type"])
                dnotes[str(U(cur["uid"]))] = f"data condicionada por restrição '{tn}' ({c['date'].replace('T', ' ')})"
            break
        g, p = min(cands, key=lambda x: x[0])
        lev_txt = None
        if g > 64:  # vínculo não encosta: nivelamento ou feriados/calendário empurraram a data
            lev_txt = f"{num(g / 24)} dias corridos"
        pt = byuid[p["uid"]]
        # se o predecessor é resumo, segue pela folha que termina por último
        while pt["summary"] and children.get(pt["uid"]):
            lv = [x for x in leaves_under(pt["uid"]) if x["finish"]]
            if not lv:
                break
            pt = max(lv, key=lambda x: (x["finish"], x["id"]))
        dedges.append({"from": U(pt["uid"]), "to": U(cur["uid"]), "type": p["type"], "lag": p["lag"] or {"value": 0, "units": "d"},
                       "viaSummary": U(via["uid"]) if via else None, "linkOwner": None, "leveling": lev_txt})
        cur = pt
    dnodes.reverse()
    dedges.reverse()
    by_row = {r["key"]: [] for r in macro}
    for u in dnodes:
        k = row_of.get(u - off)
        if k:
            by_row[k].append(u)
    IR[tag] = {
        "criterion": "Atividade crítica = Folga total ≤ 0 (critério do MS Project gravado no arquivo: TOTAL_FLOAT, limite 0 d)",
        "globalCriticalLeafUids": [U(t["uid"]) for t in crit_leaves],
        "drivingNodes": dnodes, "drivingEdges": dedges, "drivingNotes": dnotes, "drivingByRow": by_row,
        "method": ("Rastreamento retroativo a partir do marco 'Término da Pós-Parada': em cada atividade segue o vínculo "
                   "de menor folga em tempo corrido (vínculos herdados de tarefas-resumo considerados). Não recalcula o cronograma."),
    }

    # -------- marcos --------
    for t in tasks:
        if t["milestone"] and t["active"]:
            CR.append({"tank": tag, "unit": unit, "uid": U(t["uid"]), "id": t["id"], "name": t["name"], "date": t["start"],
                       "critical": t["critical"], "hold": hold is not None and t["uid"] == hold["uid"],
                       "delivery": deliv is not None and t["uid"] == deliv["uid"]})

    # -------- observações --------
    if note36:
        xR.append({"tank": tag, "observacao": note36})
    odd_lb = [t for t in tasks if t["active"] and not t["summary"] and t["baselineStart"] and pre and pre["baselineStart"]
              and D(t["baselineStart"]) < D(pre["baselineStart"])]
    if odd_lb:
        xR.append({"tank": tag, "observacao": f"Linha de base com início anterior à pré-parada em {len(odd_lb)} atividade(s) — " +
                   ", ".join(f"ID {t['id']} '{t['name']}' (LB {D(t['baselineStart']).strftime('%d/%m/%Y')})" for t in odd_lb[:3]) +
                   f". Isso puxa o início da LB do tanque para {D(root['baselineStart']).strftime('%d/%m/%Y')}; conferir no MPP."})
    if root["totalSlackH"] is not None and root["totalSlackH"] < 0:
        xR.append({"tank": tag, "observacao": f"Folga total negativa no resumo ({fmt_dur(root['totalSlack'])}): existem datas-limite não atendidas."})
    for t in tasks:
        if t["deadline"]:
            ok = D(t["finish"]) <= D(t["deadline"])
            xR.append({"tank": tag, "observacao": f"Data-limite {'atendida' if ok else 'NÃO atendida'} — ID {t['id']} '{t['name']}': data-limite "
                       f"{D(t['deadline']).strftime('%d/%m/%Y %H:%M')}, término programado {D(t['finish']).strftime('%d/%m/%Y %H:%M')}."})
    for t in tasks:
        if not t["active"]:
            xR.append({"tank": tag, "observacao": f"Tarefa inativa ID {t['id']} '{t['name']}' — desconsiderada."})
    lev = [t for t in tasks if t["levelingDelay"] and not t["summary"]]
    if lev:
        top = sorted(lev, key=lambda t: -dur_h(t["levelingDelay"]))[:4]
        xR.append({"tank": tag, "observacao": f"{len(lev)} atividades com atraso de nivelamento; maiores: " +
                   "; ".join(f"ID {t['id']} '{t['name']}' ({fmt_dur(t['levelingDelay'])})" for t in top) + "."})
    for t in tasks:
        if t["milestone"] and t["active"] and t["start"] == props["statusDate"] and not t["actualStart"]:
            xR.append({"tank": tag, "observacao": f"Marco ID {t['id']} '{t['name']}' está na data de status ({D(t['start']).strftime('%d/%m/%Y')}) sem data real — falta marcar como concluído no MPP."})

    # -------- fase atual: macroetapas em andamento na data de status --------
    act = [m["label"] for m in macro if m["kind"] != "milestone" and D(m["start"]) <= status < D(m["finish"])]
    FASE = " · ".join(act[:2]) + (f" (+{len(act)-2})" if len(act) > 2 else "") if act else None
    print(tag, "fase atual:", FASE)
    # -------- NR --------
    old = OLD_NR[tag]
    leaves_all = [t for t in tasks if t["active"] and not t["summary"]]
    s0, f0 = D(root["start"]), D(root["finish"])
    NR.append({
        "tag": tag, "id": old["id"], "systemId": old["systemId"], "unit": unit, "uid": U(root["uid"]), "taskId": 0, "wbs": "1",
        "start": root["start"], "finish": root["finish"], "duration": fmt_dur(root["duration"]),
        "durationDays": round(dur_h(root["duration"]) / 24, 2), "level": 3, "spanDays": round((f0 - s0).total_seconds() / 86400, 1),
        "phases": [{"name": p["name"], "uid": U(p["uid"]), "start": p["start"], "finish": p["finish"], "duration": fmt_dur(p["duration"]),
                    "baselineStart": p["baselineStart"], "baselineFinish": p["baselineFinish"],
                    "previsto": PREV(p),
                    "realizado": p["pctWork"]} for p in (pre, par, pos)],
        "parada": {"start": par["start"], "finish": par["finish"]},
        "holdPoint": {"uid": U(hold["uid"]), "id": hold["id"], "date": hold["start"], "critical": hold["critical"],
                      "totalSlack": fmt_dur(hold["totalSlack"])} if hold else None,
        "delivery": {"uid": U(deliv["uid"]), "id": deliv["id"], "date": deliv["start"], "name": deliv["name"]},
        "baselineStart": root["baselineStart"], "baselineFinish": root["baselineFinish"],
        "totalSlack": fmt_dur(root["totalSlack"]), "totalSlackDays": round((root["totalSlackH"] or 0) / 24, 2),
        "critical": root["critical"], "activityCount": len(leaves_all), "criticalCount": len(crit_leaves),
        "milestoneCount": sum(1 for t in leaves_all if t["milestone"]), "macro": macro,
        "statusDate": iso(status), "baselineDate": props["baselineDate"],
        "progress": {"previsto": prev, "realizado": real, "previstoFonte": prev_src, "realizadoFonte": real_src,
                     "work": round(root["work"], 2), "baselineWork": round(root["baselineWork"] or root["work"], 2),
                     "actualWork": round(root["actualWork"], 2), "texto10": text10, "semanaBoletim": iso(BWEEK),
                     "statusDate": iso(status), "desvio": None if prev is None else round(real - prev, 1)},
        "fields": {"empresaExecutante": None, "faseAtual": FASE, "status": None, "previsto": prev, "realizado": real,
                   "orcamento": None, "realizadoFinanceiro": None},
    })

# -------- meta --------
st = max(wR_status)
wR = {"revisionShort": "acompanhamento REV0 · status " + st.strftime("%d/%m/%Y"), "statusDate": iso(st),
      "baselineDate": max(n["baselineDate"] for n in NR),
      "start": min(n["start"] for n in NR), "finish": max(n["finish"] for n in NR),
      "globalFinishDrivenBy": [n["tag"] for n in NR if n["finish"] == max(x["finish"] for x in NR)]}

import os
os.makedirs(OUT, exist_ok=True)
for name, v in [("wR", wR), ("NR", NR), ("OR", OR), ("IR", IR), ("CR", CR), ("xR", xR)]:
    json.dump(v, open(f"{OUT}/{name}.json", "w"), ensure_ascii=False)
print(json.dumps(wR, ensure_ascii=False))
for n in NR:
    print(n["tag"], n["unit"], n["start"], n["finish"], "| LB", n["baselineStart"], n["baselineFinish"], "| prev", n["progress"]["previsto"],
          "real", n["progress"]["realizado"], "| crit", n["criticalCount"], "| hold", n["holdPoint"]["date"] if n["holdPoint"] else None,
          "| ent", n["delivery"]["date"], "| driving", len(IR[n["tag"]]["drivingNodes"]), IR[n["tag"]]["drivingNotes"])
print("CR", len(CR), "xR", len(xR))
