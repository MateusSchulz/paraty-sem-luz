import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { StyleSheet } from 'react-native';

import { CENTRO_PARATY, CONTORNO_MUNICIPIO, ESTILO_MAPA } from '@/lib/mapa';

export function MapaParaty() {
  return (
    <Map style={StyleSheet.absoluteFill} mapStyle={ESTILO_MAPA}>
      <Camera initialViewState={{ center: CENTRO_PARATY, zoom: 9.5 }} />
      <GeoJSONSource id="municipio" data={CONTORNO_MUNICIPIO}>
        <Layer
          id="municipio-contorno"
          type="line"
          paint={{ 'line-color': '#1F3A5F', 'line-width': 2 }}
        />
      </GeoJSONSource>
    </Map>
  );
}
