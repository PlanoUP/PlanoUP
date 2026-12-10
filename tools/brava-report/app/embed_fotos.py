"""Lê um ou mais pacotes exportados pela galeria (BRAVA_fotos_tanques_*.json) e grava new/FOTOS_EMB.json
(fotos embutidas no HTML). Mantém as já embutidas, sem duplicar (chave tanque + ts)."""
import json, sys, os
import os as _os; BASE = _os.environ.get("BRAVA_BASE", "/home/claude")
out=BASE+'/app/new/FOTOS_EMB.json'
cur=json.load(open(out)) if os.path.exists(out) else []
seen={(e['tag'],e['ts']) for e in cur}
for p in sys.argv[1:]:
    pkg=json.load(open(p,encoding='utf-8'))
    for f in pkg['fotos']:
        k=(f['tag'],f['ts'])
        if k in seen:
            for c in cur:
                if (c['tag'],c['ts'])==k: c['caption']=f.get('caption',c.get('caption','')); c['act']=f.get('act',c.get('act','')); c['date']=f.get('date',c.get('date',''))
            continue
        if not str(f.get('data','')).startswith('data:image/'): continue
        cur.append({'tag':f['tag'],'caption':f.get('caption',''),'act':f.get('act',''),'date':f.get('date',''),'ts':f['ts'],'data':f['data']}); seen.add(k)
s=json.dumps(cur,ensure_ascii=False).replace('</','<\\/')
open(out,'w',encoding='utf-8').write(s)
from collections import Counter
print(len(cur),'fotos embutidas', dict(Counter(e['tag'] for e in cur)), round(len(s)/1e6,2),'MB')
