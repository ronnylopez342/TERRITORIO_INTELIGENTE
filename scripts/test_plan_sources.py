"""Conciliación de todas las hojas de los tres XLSX descargables con su visor."""
import base64
import gzip
import hashlib
import json
from pathlib import Path
from import_plan_sources import build

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / 'data/plan-fuentes-manifest.json').read_text(encoding='utf8'))
assert [s['id'] for s in manifest['sources']] == ['2025', '2026', 'cuatrienio']
total = 0
for source in manifest['sources']:
    original = root / source['download'].lstrip('/')
    assert hashlib.sha256(original.read_bytes()).hexdigest() == source['sha256']
    archive = json.loads(gzip.decompress(base64.b64decode((root / source['archive'].lstrip('/')).read_text())))
    rebuilt = build(original)
    assert archive['sheets'] == rebuilt['sheets'], source['id'] + ': valores o fórmulas distintos'
    assert archive['sha256'] == source['sha256']
    assert len(archive['sheets']) == source['sheets']
    cells = sum(len(r['cells']) for s in archive['sheets'] for r in s['rows'])
    assert cells == source['cells']
    total += cells
    if source['id'] == '2026':
        assert archive['sheets'][1]['rows'] == [], 'Hoja1 debe conservarse vacía'
    if source['id'] == '2025':
        rows = {r['row']: r['cells'] for r in archive['sheets'][0]['rows']}
        assert rows[10]['AF'] == '0.1', 'Preservar números almacenados como texto'
        assert rows[46]['AG'] == 'O', 'No transformar una letra O en cero'
        assert 'tibagota' in rows[225]['AD'].lower(), 'No truncar localidades'
    if source['id'] in ['2025', '2026']:
        rows = {r['row']: r['cells'] for r in archive['sheets'][0]['rows']}
        name = 'plan-accion-2025-2026.b64.txt' if source['id'] == '2025' else 'plan-accion-2026-3t.gz.b64.txt'
        data = json.loads(gzip.decompress(base64.b64decode((root / 'data' / name).read_text())))
        metas = data['periods']['2025']['metas'] if source['id'] == '2025' else data['period']['metas']
        pct = 'AW' if source['id'] == '2025' else 'AU'
        budget_pct = 'BE' if source['id'] == '2025' else 'BC'
        budget = ['AY','AZ','BA','BB','BC','BD'] if source['id'] == '2025' else ['AW','AX','AY','AZ','BA','BB']
        for meta in metas:
            row = rows[meta['sourceRow']]
            for field, col in [('pct', pct), ('budgetPct', budget_pct)]:
                if isinstance(row.get(col), (int, float)):
                    assert meta[field] == row[col], f'{source["id"]} meta {meta["id"]}: precisión o cero perdido en {col}'
            for i, col in enumerate(budget):
                if isinstance(row.get(col), (int, float)):
                    assert meta['budget'][i] == row[col]
            for activity in meta['activities']:
                row = rows[activity['sourceRow']]
                assert activity['territory'] == row.get('AD' if source['id'] == '2025' else 'AB')
                cols = ['AF','AG','AH','AI','AJ','AK','AL','AM','AN','AO','AP','AQ'] if source['id'] == '2025' else ['AD','AE','AF','AG','AH','AI','AJ','AK','AL','AM','AN','AO']
                assert activity['monthsRaw'] == [row.get(c) for c in cols]
assert total == 99995
print('FUENTES EXCEL: PASS; 3 archivos exactos, 24 hojas, 99.995 celdas y sus fórmulas conciliadas.')
