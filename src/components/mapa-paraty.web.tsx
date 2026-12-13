import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { CENTRO_PARATY, CONTORNO_MUNICIPIO, ESTILO_MAPA } from '@/lib/mapa';

export function MapaParaty() {
  const container = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      style: ESTILO_MAPA,
      center: CENTRO_PARATY,
      zoom: 9.5,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.on('load', () => {
      map.addSource('municipio', { type: 'geojson', data: CONTORNO_MUNICIPIO });
      map.addLayer({
        id: 'municipio-contorno',
        type: 'line',
        source: 'municipio',
        paint: { 'line-color': '#1F3A5F', 'line-width': 2 },
      });
    });
    return () => map.remove();
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <div ref={container} style={{ position: 'absolute', inset: 0 }} />
    </View>
  );
}
