import municipio from '../../data/paraty-municipio.geojson.json';

/** Centro aproximado de Paraty (lon, lat). */
export const CENTRO_PARATY: [number, number] = [-44.75, -23.22];

/** Estilo gratuito e sem chave (OpenFreeMap, dados OpenStreetMap). */
export const ESTILO_MAPA = 'https://tiles.openfreemap.org/styles/liberty';

/** Estilo mínimo, sem rede: usado quando o mapa base não carrega. */
export const ESTILO_RESERVA = {
  version: 8 as const,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {},
  layers: [{ id: 'fundo', type: 'background' as const, paint: { 'background-color': '#DCE8F2' } }],
};

export const CONTORNO_MUNICIPIO = municipio as GeoJSON.FeatureCollection;

/** Cores do status de cada bairro (spec status-bairros). */
export const CORES_STATUS = {
  verde: '#2E9E5B',
  amarelo: '#F2B705',
  vermelho: '#D64545',
} as const;
export type CorStatus = keyof typeof CORES_STATUS;

/** Nome dos bairros sempre visível (pedido do Schulz, 13/12). */
export const LAYOUT_ROTULOS = {
  'text-field': ['get', 'nome'],
  'text-font': ['Noto Sans Regular'],
  // Bairros urbanos ficam colados no centro: letra menor com o mapa afastado.
  'text-size': [
    'interpolate', ['linear'], ['zoom'],
    9, ['case', ['==', ['get', 'zona'], 'urbana'], 6, 9],
    12, ['case', ['==', ['get', 'zona'], 'urbana'], 11, 13],
    13.5, 14,
  ],
  'text-max-width': 7,
  'text-allow-overlap': true,
  'text-ignore-placement': true,
} as const;
export const PAINT_ROTULOS = { 'text-color': '#1F3A5F', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 } as const;

/** Versões mais escuras para botões com texto branco (contraste AA). */
export const CORES_BOTAO = { vermelho: '#B83232', verde: '#1E7A45' } as const;
