"""Lê um .mpp com MPXJ e grava JSON com propriedades do projeto, campos personalizados e tarefas."""
import sys, json, jpype, mpxj  # noqa
jpype.startJVM()
from org.mpxj.reader import UniversalProjectReader
from org.mpxj import TaskField

def s(v):
    if v is None:
        return None
    return str(v)

def dur(d):
    if d is None:
        return None
    return {"v": float(d.getDuration()), "u": str(d.getUnits())}

src, out = sys.argv[1], sys.argv[2]
p = UniversalProjectReader().read(src)
pp = p.getProjectProperties()
props = {}
for m in ["getProjectTitle", "getName", "getStartDate", "getFinishDate", "getStatusDate", "getCurrentDate",
          "getMinutesPerDay", "getMinutesPerWeek", "getDaysPerMonth", "getLastSaved", "getRevision", "getAuthor",
          "getBaselineDate", "getDefaultCalendar", "getSubject", "getManager", "getCompany"]:
    try:
        props[m[3:]] = s(getattr(pp, m)())
    except Exception as e:  # noqa
        props[m[3:]] = "ERR " + str(e)

# campos personalizados com alias
aliases = {}
for cf in p.getCustomFields():
    if cf.getAlias():
        aliases[str(cf.getFieldType())] = str(cf.getAlias())

# subprojetos / tarefas externas
tasks = []
custom = [f"TEXT{i}" for i in range(1, 31)] + [f"NUMBER{i}" for i in range(1, 21)] + [f"FLAG{i}" for i in range(1, 21)] + \
         [f"DATE{i}" for i in range(1, 11)] + [f"START{i}" for i in range(1, 11)] + [f"FINISH{i}" for i in range(1, 11)] + \
         [f"DURATION{i}" for i in range(1, 11)]
for t in p.getTasks():
    if t.getID() is None:
        continue
    d = {
        "id": int(t.getID()), "uid": int(t.getUniqueID()) if t.getUniqueID() is not None else None,
        "lvl": int(t.getOutlineLevel()) if t.getOutlineLevel() is not None else None,
        "name": s(t.getName()), "wbs": s(t.getWBS()), "outline": s(t.getOutlineNumber()),
        "summary": bool(t.getSummary()), "milestone": bool(t.getMilestone()), "active": bool(t.getActive()),
        "start": s(t.getStart()), "finish": s(t.getFinish()),
        "bstart": s(t.getBaselineStart()), "bfinish": s(t.getBaselineFinish()),
        "bdur": dur(t.getBaselineDuration()), "dur": dur(t.getDuration()),
        "astart": s(t.getActualStart()), "afinish": s(t.getActualFinish()),
        "pct": s(t.getPercentageComplete()), "ppct": s(t.getPhysicalPercentComplete()),
        "wpct": s(t.getPercentageWorkComplete()),
        "work": dur(t.getWork()), "bwork": dur(t.getBaselineWork()), "awork": dur(t.getActualWork()),
        "critical": bool(t.getCritical()), "tslack": dur(t.getTotalSlack()),
        "external": bool(t.getExternalTask()), "subproj": s(t.getSubprojectFile()),
        "notes": s(t.getNotes())[:300] if t.getNotes() else None,
        "bcost": s(t.getBaselineCost()), "cost": s(t.getCost()),
        "bcws": s(t.getBCWS()), "bcwp": s(t.getBCWP()),
    }
    for b in range(1, 11):
        try:
            bs = t.getBaselineStart(b); bf = t.getBaselineFinish(b)
            if bs is not None or bf is not None:
                d[f"bstart{b}"] = s(bs); d[f"bfinish{b}"] = s(bf)
        except Exception:
            pass
    cf = {}
    for f in custom:
        try:
            v = t.get(getattr(TaskField, f))
        except Exception:
            continue
        if v is None:
            continue
        sv = str(v)
        if f.startswith("FLAG") and sv == "false":
            continue
        if f.startswith("NUMBER") and float(sv) == 0:
            continue
        cf[f] = sv
    if cf:
        d["cf"] = cf
    tasks.append(d)

json.dump({"props": props, "aliases": aliases, "tasks": tasks}, open(out, "w"), ensure_ascii=False, indent=0)
print(src.split('/')[-1], "tasks", len(tasks), "status", props.get("StatusDate"), "aliases", aliases)
