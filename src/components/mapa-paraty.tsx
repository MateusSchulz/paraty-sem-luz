import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { StyleSheet } from 'react-native';

import { ROTULOS_BAIRROS } from '@/lib/geo';
import { CENTRO_PARATY, CONTORNO_MUNICIPIO, ESTILO_MAPA, LAYOUT_ROTULOS, PAINT_ROTULOS } from '@/lib/mapa';

import type { MapaParatyProps } from './mapa-paraty.types';

export function MapaParaty({ bairros, selecionado, onSelecionar }: MapaParatyProps) {
  return (
    <Map style={StyleSheet.absoluteFill} mapStyle={ESTILO_MAPA}>
      <Camera initialViewState={{ center: CENTRO_PARATY, zoom: 9.6 }} />
      <GeoJSONSource
        id="bairros"
        data={bairros}
        onPress={(e) => {
          const id = e.nativeEvent.features?.[0]?.properties?.id;
          if (typeof id === 'number') onSelecionar(id);
        }}
      >
        <Layer id="bairros-fill" type="fill" paint={{ 'fill-color': ['get', 'cor'], 'fill-opacity': 0.45 }} />
        <Layer id="bairros-borda" type="line" paint={{ 'line-color': '#ffffff', 'line-width': 1 }} />
        <Layer
          id="bairros-selecionado"
          type="line"
          filter={['==', ['get', 'id'], selecionado ?? -1]}
          paint={{ 'line-color': '#1F3A5F', 'line-width': 3 }}
        />
      </GeoJSONSource>
      <GeoJSONSource id="municipio" data={CONTORNO_MUNICIPIO}>
        <Layer id="municipio-contorno" type="line" paint={{ 'line-color': '#1F3A5F', 'line-width': 1.5 }} />
      </GeoJSONSource>
      <GeoJSONSource id="rotulos" data={ROTULOS_BAIRROS}>
        <Layer id="bairros-nome" type="symbol" layout={LAYOUT_ROTULOS as never} paint={PAINT_ROTULOS} />
      </GeoJSONSource>
    </Map>
  );
}
