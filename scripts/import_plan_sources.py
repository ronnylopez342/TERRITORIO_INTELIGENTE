"""Importa fuentes de consulta sin modificar ni recalcular los libros originales.

Uso: python scripts/import_plan_sources.py directorio_con_los_tres_excel
Conserva valores tipados, fórmulas, hojas vacías y los XLSX exactos para descarga.
"""
import base64
import gzip
import hashlib
import json
import shutil
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
from import_asi_cumplimos32 import read_book, NS, REL

SOURCES = [
    ('2025', 'plan de acción 2025 - copia (1).xlsx', 'plan-accion-2025.xlsx', 'Plan de Acción 2025'),
    ('2026', 'Plan de Acción 2026 3T (1).xlsx', 'plan-accion-2026-3t.xlsx', 'Plan de Acción 2026 · tercer trimestre'),
    ('cuatrienio', 'Matriz de Control Cuatrienio 2024-2027 (2).xlsx', 'matriz-control-2024-2027.xlsx', 'Matriz de Control 2024–2027'),
]


def build(source):
    book = read_book(source)
    sheets = []
    with zipfile.ZipFile(source) as z:
        rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
        for sheet in ET.fromstring(z.read('xl/workbook.xml')).find('s:sheets', NS):
            target = rels[sheet.get(REL)]
            path = target.lstrip('/') if target.startswith('/') else 'xl/' + target
            cells = ET.fromstring(z.read(path)).findall('s:sheetData/s:row/s:c', NS)
            formulas = {c.get('r'): c.find('s:f', NS).text or '' for c in cells if c.find('s:f', NS) is not None}
            rows = [{'row': n, 'cells': values} for n, values in book[sheet.get('name')].items()]
            sheets.append({'name': sheet.get('name'), 'rows': rows, 'formulas': formulas})
    return {'schema': 1, 'source': source.name, 'sha256': hashlib.sha256(source.read_bytes()).hexdigest(), 'sheets': sheets}


def main(directory):
    root = Path(__file__).resolve().parents[1]
    downloads = root / 'assets/fuentes-plan-accion'
    downloads.mkdir(parents=True, exist_ok=True)
    manifest = {'schema': 1, 'sources': []}
    for key, filename, destname, label in SOURCES:
        source = directory / filename
        data = build(source)
        payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode()
        archive = f'plan-fuente-{key}.gz.b64.txt'
        (root / 'data' / archive).write_text(base64.b64encode(gzip.compress(payload, mtime=0)).decode() + '\n', encoding='ascii')
        shutil.copyfile(source, downloads / destname)
        manifest['sources'].append({'id': key, 'label': label, 'source': filename, 'sha256': data['sha256'],
                                   'archive': '/data/' + archive, 'download': '/assets/fuentes-plan-accion/' + destname,
                                   'sheets': len(data['sheets']), 'cells': sum(len(r['cells']) for s in data['sheets'] for r in s['rows'])})
    (root / 'data/plan-fuentes-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
