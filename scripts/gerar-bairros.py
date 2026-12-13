"""Gera data/bairros.geojson: polígonos de Voronoi a partir dos pontos das
comunidades (data/bairros-pontos.csv), recortados pelo contorno do município.
Aproximação inicial; refinar à mão com moradores.

Uso: python3 scripts/gerar-bairros.py
"""
import csv, json, re, unicodedata
from pathlib import Path
from shapely.geometry import MultiPoint, Point, shape, mapping
from shapely.ops import voronoi_diagram

raiz = Path(__file__).resolve().parent.parent
municipio = shape(json.loads((raiz / 'data/paraty-municipio.geojson.json').read_text())['features'][0]['geometry'])

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

pontos = list(csv.DictReader(open(raiz / 'data/bairros-pontos.csv', encoding='utf-8')))
pts = [Point(float(p['lon']), float(p['lat'])) for p in pontos]
celulas = voronoi_diagram(MultiPoint(pts), envelope=municipio.envelope.buffer(0.5))

features = []
for p, pt in zip(pontos, pts):
    cel = next(c for c in celulas.geoms if c.contains(pt))
    geom = cel.intersection(municipio)
    if geom.geom_type == 'Polygon':
        geom = geom.__class__(geom.exterior, geom.interiors)
    features.append({'type': 'Feature',
                     'properties': {'slug': slug(p['nome']), 'nome': p['nome'], 'zona': p['zona']},
                     'geometry': mapping(geom.simplify(0.0003))})

saida = raiz / 'data/bairros.geojson.json'
saida.write_text(json.dumps({'type': 'FeatureCollection', 'features': features}, ensure_ascii=False))
print(f'{len(features)} bairros -> {saida.relative_to(raiz)}')
