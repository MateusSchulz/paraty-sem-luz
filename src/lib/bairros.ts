import geo from '../../data/bairros.geojson.json';
import type { Bairro } from './tipos';

type Props = { slug: string; nome: string; zona: 'urbana' | 'rural' };

/** Limites dos bairros (rascunho, ver data/bairros-pontos.csv). id = ordem no arquivo, igual ao seed do banco. */
export const BAIRROS_GEOJSON = geo as GeoJSON.FeatureCollection<GeoJSON.Geometry, Props>;

export const BAIRROS_LOCAIS: Bairro[] = BAIRROS_GEOJSON.features.map((f, i) => ({
  id: i + 1,
  ...f.properties,
}));
