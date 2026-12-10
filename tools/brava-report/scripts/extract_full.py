"""Extrai de um .mpp tudo o que a apresentação usa: árvore de tarefas, vínculos (com folga do vínculo
no calendário do sucessor), recursos, restrições, datas-limite, folgas, LB, avanço e campos personalizados."""
import sys, json, jpype, mpxj  # noqa
jpype.startJVM()
from org.mpxj.reader import UniversalProjectReader
from org.mpxj import TaskField, TimeUnit, Duration, RelationType

src, out = sys.argv[1], sys.argv[2]
p = UniversalProjectReader().read(src)
pp = p.getProjectProperties()


def s(v):
    return None if v is None else str(v)


def dur(d):
    if d is None:
        return None
    return {"value": float(d.getDuration()), "units": str(d.getUnits())}


def hours_of(d, cal):
    """Converte uma Duration para horas (decorridas para unidades 'e*', úteis caso contrário)."""
    if d is None:
        return 0.0
    u = str(d.getUnits())
    v = float(d.getDuration())
    if u in ("h", "eh"):
        return v
    if u in ("m", "em"):
        return v / 60.0
    if u == "ed":
        return v * 24
    if u == "ew":
        return v * 24 * 7
    if u == "d":
        return v * float(pp.getMinutesPerDay()) / 60.0
    if u == "w":
        return v * float(pp.getMinutesPerWeek()) / 60.0
    if u == "%":
        return 0.0
    return v


def work_hours(cal, a, b):
    """Horas úteis entre a e b no calendário (negativo se b < a)."""
    if a is None or b is None:
        return None
    if a == b:
        return 0.0
    if b.isBefore(a):
        return -work_hours(cal, b, a)
    w = cal.getWork(a, b, TimeUnit.HOURS)
    return float(w.getDuration())


tasks = []
for t in p.getTasks():
    if t.getID() is None:
        continue
    cal = t.getEffectiveCalendar()
    preds = []
    for r in t.getPredecessors():
        pt = r.getPredecessorTask()
        typ = str(r.getType())
        lag = r.getLag()
        # data de referência do predecessor e do sucessor conforme o tipo
        pdate = pt.getFinish() if typ in ("FINISH_START", "FINISH_FINISH") else pt.getStart()
        sdate = t.getStart() if typ in ("FINISH_START", "START_START") else t.getFinish()
        gap = work_hours(cal, pdate, sdate)
        lagh = hours_of(lag, cal)
        lag_units = str(lag.getUnits()) if lag is not None else None
        if lag_units and lag_units.startswith("e") and pdate is not None and sdate is not None:
            # defasagem decorrida: compara em tempo corrido
            import datetime
            gap_e = (sdate.toEpochSecond(jpype.JClass("java.time.ZoneOffset").UTC) - pdate.toEpochSecond(jpype.JClass("java.time.ZoneOffset").UTC)) / 3600.0
            link_slack = gap_e - lagh
        else:
            link_slack = None if gap is None else gap - lagh
        preds.append({
            "uid": int(pt.getUniqueID()), "id": int(pt.getID()) if pt.getID() is not None else None,
            "type": {"FINISH_START": "FS", "START_START": "SS", "FINISH_FINISH": "FF", "START_FINISH": "SF"}.get(typ, typ),
            "lag": None if (lag is None or float(lag.getDuration()) == 0) else {"value": float(lag.getDuration()), "units": lag_units},
            "lagH": lagh, "linkSlackH": link_slack,
        })
    res = []
    for a in t.getResourceAssignments():
        rr = a.getResource()
        if rr is not None and rr.getName() is not None:
            res.append(str(rr.getName()))
    c = None
    if t.getConstraintType() is not None and str(t.getConstraintType()) not in ("AS_SOON_AS_POSSIBLE",):
        c = {"type": str(t.getConstraintType()), "date": s(t.getConstraintDate())[:16] if t.getConstraintDate() else None}
    cf = {}
    for f in ["TEXT1", "TEXT10", "TEXT11", "TEXT13", "TEXT21", "NUMBER1", "TEXT2", "TEXT3"]:
        v = t.get(getattr(TaskField, f))
        if v is not None and str(v) != "" and not (f.startswith("NUMBER") and float(str(v)) == 0):
            cf[f] = str(v)
    ld = t.getLevelingDelay()
    tasks.append({
        "id": int(t.getID()), "uid": int(t.getUniqueID()),
        "parent": int(t.getParentTask().getUniqueID()) if t.getParentTask() is not None else None,
        "outlineLevel": int(t.getOutlineLevel()) if t.getOutlineLevel() is not None else 0,
        "wbs": s(t.getWBS()), "name": s(t.getName()),
        "summary": bool(t.getSummary()), "milestone": bool(t.getMilestone()), "active": bool(t.getActive()),
        "start": s(t.getStart())[:16] if t.getStart() else None, "finish": s(t.getFinish())[:16] if t.getFinish() else None,
        "duration": dur(t.getDuration()),
        "baselineStart": s(t.getBaselineStart())[:16] if t.getBaselineStart() else None,
        "baselineFinish": s(t.getBaselineFinish())[:16] if t.getBaselineFinish() else None,
        "baselineDuration": dur(t.getBaselineDuration()),
        "actualStart": s(t.getActualStart())[:16] if t.getActualStart() else None,
        "actualFinish": s(t.getActualFinish())[:16] if t.getActualFinish() else None,
        "pctComplete": float(str(t.getPercentageComplete())) if t.getPercentageComplete() is not None else 0.0,
        "pctWork": float(str(t.getPercentageWorkComplete())) if t.getPercentageWorkComplete() is not None else 0.0,
        "work": hours_of(t.getWork(), cal), "baselineWork": hours_of(t.getBaselineWork(), cal),
        "actualWork": hours_of(t.getActualWork(), cal),
        "totalSlack": dur(t.getTotalSlack()), "totalSlackH": hours_of(t.getTotalSlack(), cal) if t.getTotalSlack() else None,
        "freeSlack": dur(t.getFreeSlack()),
        "critical": bool(t.getCritical()), "constraint": c,
        "deadline": s(t.getDeadline())[:16] if t.getDeadline() else None,
        "preds": preds, "resources": res, "cf": cf,
        "levelingDelay": dur(ld) if ld is not None and float(ld.getDuration()) != 0 else None,
        "calendar": s(cal.getName()) if cal is not None else None,
    })

props = {
    "title": s(pp.getProjectTitle()), "statusDate": s(pp.getStatusDate())[:16] if pp.getStatusDate() else None,
    "baselineDate": s(pp.getBaselineDate())[:16] if pp.getBaselineDate() else None,
    "lastSaved": s(pp.getLastSaved())[:16] if pp.getLastSaved() else None,
    "minutesPerDay": int(str(pp.getMinutesPerDay())), "author": s(pp.getAuthor()),
    "criticalSlackLimit": s(pp.getCriticalSlackLimit()),
}
json.dump({"props": props, "tasks": tasks}, open(out, "w"), ensure_ascii=False)
print(props["title"], len(tasks), props)
