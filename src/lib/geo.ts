import { BAIRROS_GEOJSON, BAIRROS_LOCAIS } from './bairros';
import { CORES_STATUS } from './mapa';
import type { StatusBairro } from './tipos';

type Anel = number[][];

function dentroDoAnel([x, y]: number[], anel: Anel) {
  let dentro = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i];
    const [xj, yj] = anel[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

function poligonos(g: GeoJSON.Geometry): Anel[][] {
  if (g.type === 'Polygon') return [g.coordinates];
  if (g.type === 'MultiPolygon') return g.coordinates;
  return [];
}

/** Bairro que contém o ponto (lon, lat), ou o mais próximo pelo centro se cair no mar. */
export function bairroNoPonto(lon: number, lat: number): number | null {
  let melhor: { id: number; d: number } | null = null;
  for (const [i, f] of BAIRROS_GEOJSON.features.entries()) {
    for (const poly of poligonos(f.geometry)) {
      if (dentroDoAnel([lon, lat], poly[0]) && !poly.slice(1).some((h) => dentroDoAnel([lon, lat], h))) return i + 1;
      const [cx, cy] = poly[0].reduce(([a, b], [x, y]) => [a + x / poly[0].length, b + y / poly[0].length], [0, 0]);
      const d = (cx - lon) ** 2 + (cy - lat) ** 2;
      if (!melhor || d < melhor.d) melhor = { id: i + 1, d };
    }
  }
  return melhor && melhor.d < 0.002 ? melhor.id : null; // ~5 km
}

/** GeoJSON dos bairros com id e cor prontos para o estilo do mapa. */
export function bairrosColoridos(status: Map<number, StatusBairro>): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: BAIRROS_GEOJSON.features.map((f, i) => {
      const id = BAIRROS_LOCAIS[i].id;
      const cor = status.get(id)?.cor ?? 'verde';
      return { ...f, id, properties: { ...f.properties, id, cor: CORES_STATUS[cor] } };
    }),
  };
}

/** Pontos para o nome de cada bairro: centro de área do maior pedaço do bairro. */
export const ROTULOS_BAIRROS: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: BAIRROS_GEOJSON.features.map((f, i) => {
    const anel = poligonos(f.geometry)
      .map((p) => p[0])
      .sort((a, b) => Math.abs(areaAnel(b)) - Math.abs(areaAnel(a)))[0];
    return {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: centroAnel(anel) },
      properties: { id: BAIRROS_LOCAIS[i].id, nome: f.properties?.nome, zona: f.properties?.zona },
    };
  }),
};

function areaAnel(anel: Anel) {
  let a = 0;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) a += anel[j][0] * anel[i][1] - anel[i][0] * anel[j][1];
  return a / 2;
}

function centroAnel(anel: Anel): number[] {
  const a = areaAnel(anel);
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const k = anel[j][0] * anel[i][1] - anel[i][0] * anel[j][1];
    cx += (anel[j][0] + anel[i][0]) * k;
    cy += (anel[j][1] + anel[i][1]) * k;
  }
  return [cx / (6 * a), cy / (6 * a)];
}
