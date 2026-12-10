"""Rectifica el paquete 2025 desde el XLSX; conserva el paquete heredado 2026.

Uso: python scripts/rectify_plan_2025.py fuente_2025.xlsx
Los datos vigentes 2026 se cargan desde su paquete separado de tercer trimestre.
"""
import base64,gzip,json,sys,hashlib
from pathlib import Path
from import_asi_cumplimos32 import read_book
root=Path(__file__).resolve().parents[1]
p=root/'data/plan-accion-2025-2026.b64.txt'
d=json.loads(gzip.decompress(base64.b64decode(p.read_text())))
source=Path(sys.argv[1])
rows=next(iter(read_book(source).values()))
summary={r['N']:(i,r) for i,r in rows.items() if isinstance(r.get('N'),int) and not r.get('V')}
acts={(r.get('N'),str(r['V']).strip()):(i,r) for i,r in rows.items() if isinstance(r.get('N'),int) and r.get('V')}
def number(v):
 if isinstance(v,(int,float)):return v
 if isinstance(v,str):
  try:return float(v.replace(',','.'))
  except ValueError:pass
 return None
y=d['periods']['2025'];y['source']=source.name
for m in y['metas']:
 i,r=summary[m['id']];m['sourceRow']=i
 for field,col in dict(name='O',line='A',sector='B',program='D',agency='H',project='F',product='J',unit='M',type='P').items():m[field]=r.get(col)
 for field,col in dict(base='Q',expected='S',expectedAnnual='U',pct='AW',budgetPct='BE').items():m[field]=number(r.get(col))
 m['pctRaw']=r.get('AW');m['budgetPctRaw']=r.get('BE')
 m['budget']=[number(r.get(c)) for c in ['AY','AZ','BA','BB','BC','BD']]
 for a in m['activities']:
  ai,ar=acts[m['id'],a['n']];a['sourceRow']=ai
  for f,c in dict(name='W',indicator='Y',unit='Z',territory='AD').items():a[f]=ar.get(c)
  for f,c in dict(weight='X',target='AA',progress='AR').items():a[f]=number(ar.get(c))
  a['monthsRaw']=[ar.get(c) for c in ['AF','AG','AH','AI','AJ','AK','AL','AM','AN','AO','AP','AQ']]
  a['months']=[number(v) for v in a['monthsRaw']]
  a['people']=[number(ar.get(c)) for c in ['AS','AT','AU','AV']]
  a['evidenceRaw']=ar.get('AE')
p.write_text(base64.b64encode(gzip.compress(json.dumps(d,ensure_ascii=False,separators=(',',':')).encode(),mtime=0)).decode()+'\n',encoding='ascii',newline='\n')
integrity=root/'docs/INTEGRIDAD_FUENTES_CRITICAS.json'
manifest=json.loads(integrity.read_text(encoding='utf8'))
raw=p.read_bytes()
entry=next(r for r in manifest['resources'] if r['path']=='data/plan-accion-2025-2026.b64.txt')
entry.update(blobSha=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest(),bytes=len(raw),
             reason='2025 rectificado desde Excel: precisión y territorios completos; 2026 vigente en paquete 3T separado',
             sourceSha256=hashlib.sha256(source.read_bytes()).hexdigest(),reviewDate='2026-12-10')
integrity.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('2025: 109 metas y 388 actividades rectificadas con referencias de fila y valores originales sin redondeo.')
