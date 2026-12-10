import sys, jpype, mpxj
jpype.startJVM()
from org.mpxj.reader import UniversalProjectReader
p = UniversalProjectReader().read(sys.argv[1])
for cf in p.getCustomFields():
    print("CF", cf.getFieldType(), "| alias:", cf.getAlias(), "| lookup:", cf.getLookupTable().size() if cf.getLookupTable() else None)
for t in p.getTables():
    cols=[(str(c.getFieldType()), str(c.getTitle()) if c.getTitle() else None) for c in t.getColumns()]
    print("TABLE", t.getName(), cols)
for v in p.getViews():
    print("VIEW", v.getName(), v.getType(), getattr(v,'getTableName', lambda: None)())
