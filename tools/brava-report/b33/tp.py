import sys, jpype, mpxj, json, datetime as dt
jpype.startJVM()
from org.mpxj.reader import UniversalProjectReader
from org.mpxj import LocalDateTimeRange, TimeUnit
LDT=jpype.JClass('java.time.LocalDateTime'); ArrayList=jpype.JClass('java.util.ArrayList')
src, start, nweeks, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
p=UniversalProjectReader().read(src)
d0=dt.datetime.fromisoformat(start)
ranges=ArrayList()
for k in range(nweeks):
    a=d0+dt.timedelta(days=7*k); b=a+dt.timedelta(days=7)
    ranges.add(LocalDateTimeRange(LDT.of(a.year,a.month,a.day,0,0), LDT.of(b.year,b.month,b.day,0,0)))
res=[]
def hv(lst):
    o=[]
    for x in lst:
        o.append(None if x is None else float(x.convertUnits(TimeUnit.HOURS, p.getProjectProperties()).getDuration()))
    return o
for t in p.getTasks():
    if t.getID() is None: continue
    r={'id':int(t.getID()),'name':str(t.getName()),'summary':bool(t.getSummary())}
    for k,fn in (('work',lambda: t.getTimephasedWork(ranges,TimeUnit.HOURS)),('base',lambda: t.getTimephasedBaselineWork(0,ranges,TimeUnit.HOURS)),('planned',lambda: t.getTimephasedPlannedWork(ranges,TimeUnit.HOURS))):
        try: r[k]=hv(fn())
        except Exception as e: r[k]=str(e)[:80]
    res.append(r)
json.dump(res,open(out,'w'))
print('ok',len(res))
