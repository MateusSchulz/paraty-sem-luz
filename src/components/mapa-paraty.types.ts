export interface MapaParatyProps {
  /** GeoJSON dos bairros com propriedades `id` e `cor`. */
  bairros: GeoJSON.FeatureCollection;
  selecionado: number | null;
  onSelecionar: (bairroId: number) => void;
}
