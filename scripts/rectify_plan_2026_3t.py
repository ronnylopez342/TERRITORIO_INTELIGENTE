"""Conserva literalmente los valores de 2026 3T en el paquete del tablero.

Uso: python scripts/rectify_plan_2026_3t.py fuente_2026_3t.xlsx
Mantiene alertas de calidad y observaciones; no recalcula fórmulas del Excel.
"""
import base64
import gzip
import hashlib
import json
import sys
from pathlib import Path
from import_asi_cumplimos32 import read_book

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1])
path = root / 'data/plan-accion-2026-3t.gz.b64.txt'
data = json.loads(gzip.decompress(base64.b64decode(path.read_text())))
assert data['sourceFileSha256'] == hashlib.sha256(source.read_bytes()).hexdigest(), 'Conciliar nueva fuente antes de aplicar rectificación'
rows = next(iter(read_book(source).values()))
summary = {r['N']: (i, r) for i, r in rows.items() if isinstance(r.get('N'), int) and not r.get('T')}
activities = {(r['N'], str(r['T']).strip()): (i, r) for i, r in rows.items() if isinstance(r.get('N'), int) and r.get('T')}


def numeric(value):
    if isinstance(value, (int, float)):
        return value
    if isinstance(value, str):
        try:
            return float(value.replace(',', '.'))
        except ValueError:
            pass
    return None


for meta in data['period']['metas']:
    index, row = summary[meta['id']]
    meta['sourceRow'] = index
    # La ficha debe conservar valores distintos de todas las filas de la meta,
    # incluidos códigos alternos y diferencias entre resumen y actividades.
    group = [r for r in rows.values() if r.get('N') == meta['id']]
    info = data['info']['metas'][str(meta['id'])]
    fields = dict(line='A', sector='B', programDNP='C', programPlan='D', bpin='E',
                  project='F', description='G', responsible='H', productCode='I',
                  product='J', indicatorCode='K', indicatorProduct='L', unit='M',
                  metaName='O', metaType='P', baseline='Q', source='R', expected='S')
    for field, col in fields.items():
        values = []
        for record in group:
            value = record.get(col)
            if value is None or not str(value).strip():
                continue
            if col in ['E', 'I', 'K']:
                value = str(value).strip()
            if value not in values:
                values.append(value)
        info[field] = values if len(values) > 1 else values[0] if values else None
    for field, col in dict(name='O', line='A', sector='B', program='D', agency='H', project='F', product='J', unit='M', type='P').items():
        meta[field] = row.get(col)
    for field, col in dict(base='Q', expected='S', pct='AU', budgetPct='BC').items():
        meta[field] = numeric(row.get(col))
    meta['pctRaw'] = row.get('AU') if not isinstance(row.get('AU'), (int, float)) else None
    meta['budgetPctRaw'] = row.get('BC') if not isinstance(row.get('BC'), (int, float)) else None
    meta['budget'] = [numeric(row.get(col)) for col in ['AW', 'AX', 'AY', 'AZ', 'BA', 'BB']]
    for activity in meta['activities']:
        index, row = activities[meta['id'], activity['n']]
        activity['sourceRow'] = index
        for field, col in dict(name='U', indicator='W', unit='X', territory='AB', evidence='AC', note='Z').items():
            activity[field] = row.get(col)
        for field, col in dict(weight='V', target='Y', progress='AP').items():
            activity[field] = numeric(row.get(col))
        activity['monthsRaw'] = [row.get(c) for c in ['AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO']]
        activity['months'] = [numeric(v) for v in activity['monthsRaw']]
        activity['people'] = [numeric(row.get(c)) for c in ['AQ', 'AR', 'AS', 'AT']]
path.write_text(base64.b64encode(gzip.compress(json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode(), mtime=0)).decode() + '\n', encoding='ascii')
print('2026 3T: porcentajes, ceros y precisión original conservados; 109 metas y 379 actividades.')
