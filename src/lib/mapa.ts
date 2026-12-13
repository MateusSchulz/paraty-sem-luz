import municipio from '../../data/paraty-municipio.geojson.json';

/** Centro aproximado de Paraty (lon, lat). */
export const CENTRO_PARATY: [number, number] = [-44.75, -23.22];

/** Estilo gratuito e sem chave (OpenFreeMap, dados OpenStreetMap). */
export const ESTILO_MAPA = 'https://tiles.openfreemap.org/styles/liberty';

/** Estilo mínimo, sem rede: usado quando o mapa base não carrega. */
export const ESTILO_RESERVA = {
  version: 8 as const,
  sources: {},
  layers: [{ id: 'fundo', type: 'background' as const, paint: { 'background-color': '#DCE8F2' } }],
};

export const CONTORNO_MUNICIPIO = municipio as GeoJSON.FeatureCollection;

/** Cores do status de cada bairro (spec status-bairros). */
export const CORES_STATUS = {
  verde: '#2E9E5B',
  amarelo: '#F2B705',
  vermelho: '#D64545',
  cinza: '#9AA0A6',
} as const;
export type CorStatus = keyof typeof CORES_STATUS;
